import { z } from "zod";
import { sanitizeForHtml } from "../middleware/sanitize.js";

const email = z.string().email("Invalid email").max(255).trim();
const password = z.string().min(8, "Password must be at least 8 characters").max(128);
const name = z.string().min(1, "Name required").max(100).trim().transform(sanitizeForHtml);

export const registerSchema = z.object({
  email,
  password,
  name,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password required"),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token required"),
});

export const updateProfileSchema = z.object({
  name: name.optional(),
  avatar: z.union([z.string().url(), z.literal("")]).optional(),
});

export const forgotPasswordSchema = z.object({
  email,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token required"),
  password,
});
