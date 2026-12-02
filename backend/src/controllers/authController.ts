import { type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { User } from "../models/User.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { env } from "../config/env.js";
import { sendPasswordResetEmail, isEmailConfigured } from "../services/email.js";
import type { IUser } from "../models/User.js";

export function signAccessToken(user: IUser): string {
  return jwt.sign(
    { sub: user._id.toString(), email: user.email, type: "access" },
    env.jwtSecret,
    { expiresIn: env.jwtAccessExpiresIn } as jwt.SignOptions
  );
}

function signRefreshTokenPayload(userId: string): string {
  return jwt.sign(
    { sub: userId, type: "refresh" },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn } as jwt.SignOptions
  );
}

function getAccessTokenExpiresInSeconds(): number {
  const m = env.jwtAccessExpiresIn.match(/^(\d+)([smh])$/);
  if (!m) return 900;
  const n = Number(m[1]);
  const u = m[2];
  if (u === "s") return n;
  if (u === "m") return n * 60;
  if (u === "h") return n * 3600;
  return 900;
}

async function createRefreshTokenForUser(userId: string): Promise<{ refreshToken: string; expiresAt: Date }> {
  const expiresIn = env.jwtRefreshExpiresIn;
  const token = signRefreshTokenPayload(userId);
  const expiresAt = new Date();
  const m = expiresIn.match(/^(\d+)([smhd])$/);
  if (m) {
    const n = Number(m[1]);
    const u = m[2];
    if (u === "d") expiresAt.setDate(expiresAt.getDate() + n);
    else if (u === "h") expiresAt.setHours(expiresAt.getHours() + n);
    else if (u === "m") expiresAt.setMinutes(expiresAt.getMinutes() + n);
    else expiresAt.setSeconds(expiresAt.getSeconds() + n);
  } else {
    expiresAt.setDate(expiresAt.getDate() + 7);
  }
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  await RefreshToken.create({ userId: userId, tokenHash, expiresAt });
  return { refreshToken: token, expiresAt };
}

async function tokensResponse(user: IUser): Promise<{ accessToken: string; refreshToken: string; expiresIn: number }> {
  const accessToken = signAccessToken(user);
  const { refreshToken } = await createRefreshTokenForUser(user._id.toString());
  return {
    accessToken,
    refreshToken,
    expiresIn: getAccessTokenExpiresInSeconds(),
  };
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const { email, password, name } = req.body as { email?: string; password?: string; name?: string };
    if (!email || !password || !name) {
      res.status(400).json({ error: "Email, password and name required" });
      return;
    }
    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({ error: "Email already registered" });
      return;
    }
    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({ email, password: hashed, name });
    const tokens = await tokensResponse(user);
    res.status(201).json({
      user: { id: user._id, email: user.email, name: user.name, avatar: user.avatar, role: user.role ?? "user" },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
      token: tokens.accessToken,
    });
  } catch (err) {
    res.status(500).json({ error: "Registration failed" });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }
    const user = await User.findOne({ email });
    if (!user?.password) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    if (user.isBlocked) {
      res.status(403).json({ error: "Account is disabled" });
      return;
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const tokens = await tokensResponse(user);
    res.json({
      user: { id: user._id, email: user.email, name: user.name, avatar: user.avatar, role: user.role ?? "user" },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
      token: tokens.accessToken,
    });
  } catch (err) {
    res.status(500).json({ error: "Login failed" });
  }
}

export async function refresh(req: Request, res: Response): Promise<void> {
  try {
    const { refreshToken: token } = req.body as { refreshToken?: string };
    const raw = token ?? req.headers["x-refresh-token"];
    if (!raw || typeof raw !== "string") {
      res.status(400).json({ error: "Refresh token required" });
      return;
    }
    const decoded = jwt.verify(raw, env.jwtRefreshSecret) as { sub?: string; type?: string };
    if (decoded.type !== "refresh" || !decoded.sub) {
      res.status(401).json({ error: "Invalid refresh token" });
      return;
    }
    const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
    const stored = await RefreshToken.findOne({ userId: decoded.sub, tokenHash, expiresAt: { $gt: new Date() } });
    if (!stored) {
      res.status(401).json({ error: "Refresh token expired or invalid" });
      return;
    }
    await RefreshToken.deleteOne({ _id: stored._id });
    const user = await User.findById(decoded.sub);
    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }
    if (user.isBlocked) {
      res.status(403).json({ error: "Account is disabled" });
      return;
    }
    const tokens = await tokensResponse(user);
    res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
    });
  } catch (err) {
    res.status(401).json({ error: "Invalid refresh token" });
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  try {
    const { refreshToken: token } = req.body as { refreshToken?: string };
    const raw = token ?? req.headers["x-refresh-token"];
    if (raw && typeof raw === "string") {
      const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
      await RefreshToken.deleteMany({ tokenHash });
    }
    res.json({ message: "Logged out" });
  } catch (err) {
    res.status(500).json({ error: "Logout failed" });
  }
}

export function me(req: Request, res: Response): void {
  const user = req.user as IUser | undefined;
  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  res.json({
    user: { id: user._id, email: user.email, name: user.name, avatar: user.avatar, role: user.role ?? "user" },
  });
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user as IUser;
    const { name, avatar } = req.body as { name?: string; avatar?: string };
    if (name != null && typeof name === "string") user.name = name.trim();
    if (avatar != null && typeof avatar === "string") user.avatar = avatar.trim() || undefined;
    await user.save();
    res.json({
      user: { id: user._id, email: user.email, name: user.name, avatar: user.avatar, role: user.role ?? "user" },
    });
  } catch (err) {
    res.status(500).json({ error: "Update failed" });
  }
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  try {
    const { email } = req.body as { email?: string };
    if (!email) {
      res.status(400).json({ error: "Email required" });
      return;
    }
    const crypto = await import("crypto");
    const user = await User.findOne({ email });
    const message = "If an account with that email exists, a reset link has been sent.";
    if (!user) {
      res.json({ message });
      return;
    }
    const token = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = token;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
    const { getBackendUrl } = await import("../config/env.js");
    const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";
    const resetLink = `${frontendUrl}/auth/reset-password?token=${token}`;
    if (process.env.NODE_ENV === "development" && !isEmailConfigured()) {
      res.json({ message, resetLink });
      return;
    }
    await sendPasswordResetEmail(email, resetLink, user.name);
    res.json({ message });
  } catch (err) {
    res.status(500).json({ error: "Request failed" });
  }
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  try {
    const { token, password } = req.body as { token?: string; password?: string };
    if (!token || !password || password.length < 8) {
      res.status(400).json({ error: "Valid token and password (min 8 characters) required" });
      return;
    }
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    });
    if (!user) {
      res.status(400).json({ error: "Invalid or expired reset link" });
      return;
    }
    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ message: "Password reset successful" });
  } catch (err) {
    res.status(500).json({ error: "Reset failed" });
  }
}
