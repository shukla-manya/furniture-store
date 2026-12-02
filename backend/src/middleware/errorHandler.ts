import { type Request, type Response, type NextFunction } from "express";
import { captureException } from "../lib/errorTracker.js";
import { env } from "../config/env.js";

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  captureException(err, {
    req: { method: req.method, url: req.originalUrl, path: req.path },
  });

  const status = (err as { status?: number }).status ?? 500;
  const message = env.nodeEnv === "production"
    ? "Internal server error"
    : (err instanceof Error ? err.message : String(err));

  if (!res.headersSent) {
    res.status(status).json({ error: message });
  }
}
