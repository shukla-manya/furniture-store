import { type Request, type Response, type NextFunction } from "express";
import { sanitizeForHtml } from "./sanitize.js";

function sanitizeValue(value: unknown): unknown {
  if (typeof value === "string") return sanitizeForHtml(value);
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = sanitizeValue(v);
    return out;
  }
  return value;
}

export function sanitizeBody(_req: Request, res: Response, next: NextFunction): void {
  if (_req.body && typeof _req.body === "object") {
    _req.body = sanitizeValue(_req.body) as Request["body"];
  }
  next();
}
