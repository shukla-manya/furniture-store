import { logger } from "../config/logger.js";

export type ErrorContext = Record<string, unknown> & { req?: { method?: string; url?: string; path?: string } };

let sentryCaptureException: ((err: unknown, context?: ErrorContext) => void) | null = null;

export async function initErrorTracker(): Promise<void> {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn || !dsn.startsWith("https://")) return;
  try {
    const Sentry = await import("@sentry/node");
    Sentry.init({
      dsn,
      environment: process.env.NODE_ENV ?? "development",
      tracesSampleRate: 0.1,
    });
    sentryCaptureException = (err: unknown, context?: ErrorContext) => {
      Sentry.withScope((scope) => {
        if (context?.req) {
          scope.setTag("method", context.req.method);
          scope.setTag("url", context.req.url ?? context.req.path);
        }
        Object.entries(context ?? {}).forEach(([k, v]) => {
          if (k !== "req" && v !== undefined) scope.setExtra(k, v);
        });
        Sentry.captureException(err);
      });
    };
    logger.info("Sentry error tracking enabled");
  } catch {
  }
}

export function captureException(err: unknown, context?: ErrorContext): void {
  const message = err instanceof Error ? err.message : String(err);
  const stack = err instanceof Error ? err.stack : undefined;
  logger.error(message, { stack, ...context });
  if (sentryCaptureException) {
    try {
      sentryCaptureException(err, context);
    } catch {
    }
  }
}
