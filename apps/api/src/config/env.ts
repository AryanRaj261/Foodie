import dotenv from "dotenv";
import path from "node:path";
import { z } from "zod";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "staging", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  APP_URL: z.string().url().default("http://localhost:3000"),
  API_URL: z.string().url().default("http://localhost:4000"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  MONGODB_URI: z.string().optional(),
  USE_MEMORY_DB: z.string().optional(),
  REDIS_URL: z.string().optional(),
  JWT_SECRET: z.string().min(16).default("dev-only-foodiehub-jwt-secret-change-in-prod-32"),
  JWT_REFRESH_SECRET: z.string().min(16).default("dev-only-foodiehub-refresh-secret-change-prod"),
  JWT_ACCESS_TTL: z.string().default("15m"),
  JWT_REFRESH_TTL: z.string().default("7d"),
  COOKIE_SECURE: z.string().optional(),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CDN_IMAGE_BASE_URL: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
  METRICS_TOKEN: z.string().optional(),
  ENABLE_SWAGGER: z.string().optional(),
  SEED_ON_BOOT: z.string().default("true"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === "production") {
  if (data.JWT_SECRET.startsWith("dev-only-") || data.JWT_REFRESH_SECRET.startsWith("dev-only-")) {
    throw new Error("Production requires strong custom JWT_SECRET and JWT_REFRESH_SECRET values.");
  }
  if (!data.MONGODB_URI) {
    throw new Error("Production requires MONGODB_URI to be configured.");
  }
}

export const env = {
  ...data,
  isProd: data.NODE_ENV === "production",
  isTest: data.NODE_ENV === "test",
  cookieSecure: data.COOKIE_SECURE ? data.COOKIE_SECURE === "true" : data.NODE_ENV === "production",
  corsOrigins: data.CORS_ORIGIN.split(",").map((o) => o.trim()).filter(Boolean),
  hasRazorpay: Boolean(data.RAZORPAY_KEY_ID && data.RAZORPAY_KEY_SECRET),
  hasStripe: Boolean(data.STRIPE_SECRET_KEY),
  hasCloudinary: Boolean(data.CLOUDINARY_CLOUD_NAME && data.CLOUDINARY_API_KEY && data.CLOUDINARY_API_SECRET),
};
