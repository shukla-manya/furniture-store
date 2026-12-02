import { type Request, type Response, type NextFunction } from "express";
import { type z, type ZodSchema, type ZodError } from "zod";

export type ValidateSource = "body" | "query" | "params";

export function validate<T extends ZodSchema>(schema: T, source: ValidateSource = "body") {
  return (req: Request, res: Response, next: NextFunction): void => {
    const raw = req[source];
    const result = schema.safeParse(raw);
    if (result.success) {
      (req as Request & Record<ValidateSource, z.infer<T>>)[source] = result.data;
      next();
      return;
    }
    const err = result.error as ZodError;
    const first = err.errors[0];
    const message = first ? `${first.path.join(".")}: ${first.message}` : "Validation failed";
    res.status(400).json({ error: message, details: err.flatten() });
  };
}
