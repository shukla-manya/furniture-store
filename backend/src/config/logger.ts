import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import winston from "winston";
import { env } from "./env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const logLevel = env.logLevel;
const logsDir = path.join(__dirname, "..", "..", "logs");

if (env.nodeEnv === "production") {
  try {
    fs.mkdirSync(logsDir, { recursive: true });
  } catch {
  }
}

const jsonFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  winston.format.printf(({ level, message, timestamp, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
    return `${timestamp} ${level}: ${message}${metaStr}`;
  })
);

const transports: winston.transport[] = [
  new winston.transports.Console({
    format: consoleFormat,
  }),
];

if (env.nodeEnv === "production") {
  transports.push(
    new winston.transports.File({
      filename: path.join(logsDir, "error.log"),
      level: "error",
      format: jsonFormat,
    }),
    new winston.transports.File({
      filename: path.join(logsDir, "combined.log"),
      format: jsonFormat,
    })
  );
}

export const logger = winston.createLogger({
  level: logLevel,
  defaultMeta: { service: "furniture-store-api" },
  transports,
});
