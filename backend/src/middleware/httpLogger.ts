import morgan from "morgan";
import { logger } from "../config/logger.js";
import { env } from "../config/env.js";

const stream = {
  write: (message: string) => {
    const trimmed = message.trim();
    if (trimmed) logger.info(trimmed, { layer: "http" });
  },
};

const skip = (req: { url?: string }) => env.nodeEnv === "production" && req.url === "/health";

export const httpLogger = morgan(
  ":method :url :status :response-time ms - :res[content-length]",
  { stream, skip }
);
