import pino from "pino";
import { env } from "./env";

export const logger = pino({
  level: env.isTest ? "silent" : env.LOG_LEVEL,
  redact: {
    paths: ["req.headers.authorization", "req.headers.cookie", "password", "passwordHash", "token"],
    censor: "[REDACTED]",
  },
  base: { service: "foodiehub-api", env: env.NODE_ENV },
});
