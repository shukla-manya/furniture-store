import crypto from "crypto";
import { type Request, type Response, type NextFunction } from "express";
import { env } from "../config/env.js";

const CSRF_COOKIE_NAME = "csrf_token";
const CSRF_HEADER = "x-csrf-token";
const COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const csrfEnabled = env.csrfProtection;

function getTokenFromCookie(req: Request): string | undefined {
  const cookie = req.cookies?.[CSRF_COOKIE_NAME];
  return typeof cookie === "string" ? cookie : undefined;
}

export function setCsrfCookie(_req: Request, res: Response, next: NextFunction): void {
  if (!csrfEnabled) {
    next();
    return;
  }
  const token = crypto.randomBytes(32).toString("hex");
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: env.nodeEnv === "production",
    sameSite: "strict",
    maxAge: COOKIE_MAX_AGE_MS,
    path: "/",
  });
  (res as Response & { csrfToken?: string }).csrfToken = token;
  next();
}

export function validateCsrf(req: Request, res: Response, next: NextFunction): void {
  if (!csrfEnabled) {
    next();
    return;
  }
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    next();
    return;
  }
  const bearer = req.headers.authorization?.startsWith("Bearer ");
  if (bearer) {
    next();
    return;
  }
  const cookieToken = getTokenFromCookie(req);
  const headerToken = req.headers[CSRF_HEADER] as string | undefined;
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    res.status(403).json({ error: "Invalid or missing CSRF token" });
    return;
  }
  next();
}
