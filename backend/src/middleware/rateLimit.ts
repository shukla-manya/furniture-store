import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

const isProd = env.nodeEnv === "production";

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 100 : 1000,
  message: { error: "Too many requests, please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 10 : 50,
  message: { error: "Too many authentication attempts." },
  standardHeaders: true,
  legacyHeaders: false,
});

export const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 5 : 20,
  message: { error: "Too many password reset attempts." },
  standardHeaders: true,
  legacyHeaders: false,
});
