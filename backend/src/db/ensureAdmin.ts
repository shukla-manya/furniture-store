import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

/**
 * Creates or updates the admin user from ADMIN_EMAIL and ADMIN_PASSWORD when set.
 * Called after DB connect on server start.
 */
export async function ensureAdminUser(): Promise<void> {
  const email = env.adminEmail?.trim();
  const password = env.adminPassword;

  if (!email || !password) {
    return;
  }

  try {
    const hashed = await bcrypt.hash(password, 12);
    const name = "Admin";

    const existing = await User.findOne({ email });

    if (existing) {
      existing.role = "admin";
      existing.password = hashed;
      existing.name = name;
      await existing.save();
      logger.info("Admin user updated from env", { email });
    } else {
      await User.create({
        email,
        password: hashed,
        name,
        role: "admin",
      });
      logger.info("Admin user created from env", { email });
    }
  } catch (err) {
    logger.error("Failed to ensure admin user", { error: err });
  }
}
