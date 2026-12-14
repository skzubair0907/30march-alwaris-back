import http from "http";
import app from "./src/app.js";
import { env } from "./src/config/env.js";
import { connectDb } from "./src/config/db.js";
import { logger } from "./src/config/logger.js";
import bcrypt from "bcryptjs";
import { UserModel } from "./src/modules/user/user.model.js";

async function ensureAdmin() {
  const email = (process.env.ADMIN_EMAIL || process.env.admin_email || "admin@companyname.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || process.env.admin_password;
  if (!password) {
    logger.warn("ADMIN_PASSWORD is not configured; skipping automatic admin seed");
    return;
  }

  const existing = await UserModel.findOne({ email, isDeleted: false });
  if (existing) return;

  const passwordHash = await bcrypt.hash(password, 12);
  await UserModel.create({
    name: process.env.ADMIN_NAME || process.env.admin_name || "System Admin",
    email,
    passwordHash,
    role: "Admin",
    isActive: true,
  });
  logger.info({ email }, "Admin account seeded");
}

async function bootstrap() {
  const server = http.createServer(app);
  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, "API listening");
  });

  // Bind the Render-assigned port before waiting for MongoDB. Render's port
  // scan can then succeed even when the database needs time to wake up.
  while (true) {
    try {
      await connectDb();
      await ensureAdmin();
      logger.info("Application initialization completed");
      break;
    } catch (err) {
      logger.error({ err }, "Application initialization failed; retrying in 15 seconds");
      await new Promise((resolve) => setTimeout(resolve, 15_000));
    }
  }
}

bootstrap().catch((err) => {
  logger.fatal(err, "Failed to start server");
  process.exit(1);
});
