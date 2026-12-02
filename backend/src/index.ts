import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import yaml from "yaml";
import swaggerUi from "swagger-ui-express";
import express, { type Response } from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import cors from "cors";
import passport from "passport";
import { connectDb } from "./db/connect.js";
import { ensureAdminUser } from "./db/ensureAdmin.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { validateCsrf, setCsrfCookie } from "./middleware/csrf.js";
import { httpLogger } from "./middleware/httpLogger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.js";
import paymentRoutes from "./routes/payments.js";
import adminRoutes from "./routes/admin.js";
import productRoutes from "./routes/products.js";
import categoryRoutes from "./routes/categories.js";
import cartRoutes from "./routes/cart.js";
import couponRoutes from "./routes/coupons.js";
import orderRoutes from "./routes/orders.js";
import addressRoutes from "./routes/addresses.js";
import uploadRoutes from "./routes/uploads.js";
import paymentsWebhookRoutes from "./routes/paymentsWebhook.js";
import { createSocketServer } from "./socket/index.js";

import "./config/passport.js";
import { initErrorTracker } from "./lib/errorTracker.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

void initErrorTracker();
const app = express();
const httpServer = createServer(app);

app.use(helmet({
  contentSecurityPolicy: env.nodeEnv === "production",
  crossOriginEmbedderPolicy: false,
}));

app.use(cors({ origin: env.frontendUrl, credentials: true }));

app.use("/api/payments/webhook", express.raw({ type: "application/json" }), paymentsWebhookRoutes);

app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());

app.use(httpLogger);

app.use("/api", apiLimiter);
app.use("/api", validateCsrf);

app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

const openapiPath = path.join(__dirname, "..", "openapi.yaml");
const openapiSpec = yaml.parse(fs.readFileSync(openapiPath, "utf8"));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapiSpec));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/api/csrf", setCsrfCookie, (_req, res) => {
  const token = (res as Response & { csrfToken?: string }).csrfToken ?? "";
  res.json({ csrfToken: token });
});

app.get("/health/db", async (_req, res) => {
  try {
    await connectDb();
    res.json({ status: "ok", db: "connected" });
  } catch (err) {
    logger.warn("Health check: DB disconnected", { error: err });
    res.status(503).json({ status: "error", db: "disconnected" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/uploads", uploadRoutes);

app.use(errorHandler);

createSocketServer(httpServer);

httpServer.listen(env.port, async () => {
  try {
    await connectDb();
    await ensureAdminUser();
    logger.info(`Server running on http://localhost:${env.port} (MongoDB connected)`);
  } catch (err) {
    logger.error("MongoDB connection failed", { error: err });
    process.exitCode = 1;
  }
});
