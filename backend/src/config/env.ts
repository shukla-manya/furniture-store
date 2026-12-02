import "dotenv/config";

function getEnv(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required env: ${key}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  mongoUri: getEnv("MONGODB_URI", "mongodb://localhost:27017/furniture-store"),
  frontendUrl: getEnv("FRONTEND_URL", "http://localhost:3000"),
  jwtSecret: getEnv("JWT_SECRET", "dev-jwt-secret-change-in-production"),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? "15m",
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? "7d",
  jwtRefreshSecret: getEnv("JWT_REFRESH_SECRET", "dev-refresh-secret-change-in-production"),
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? "",
  backendUrl: process.env.BACKEND_URL ?? "",
  smtpHost: process.env.SMTP_HOST ?? "",
  smtpPort: Number(process.env.SMTP_PORT ?? 587),
  smtpSecure: process.env.SMTP_SECURE === "true",
  smtpUser: process.env.SMTP_USER ?? "",
  smtpPass: process.env.SMTP_PASS ?? "",
  emailFrom: process.env.RESET_EMAIL_FROM ?? process.env.SMTP_USER ?? process.env.EMAIL_FROM ?? "noreply@example.com",
  elasticsearchNode: process.env.ELASTICSEARCH_NODE ?? process.env.ELASTICSEARCH_URL ?? "",
  csrfProtection: process.env.CSRF_PROTECTION === "true",
  logLevel: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "info" : "debug"),
  sentryDsn: process.env.SENTRY_DSN ?? "",
  adminEmail: process.env.ADMIN_EMAIL ?? "",
  adminPassword: process.env.ADMIN_PASSWORD ?? "",
} as const;

export function getBackendUrl(): string {
  return env.backendUrl || `http://localhost:${env.port}`;
}
