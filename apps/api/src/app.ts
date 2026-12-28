import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { apmMiddleware } from "./config/monitoring";
import { openApiSpec } from "./config/swagger";
import { apiRateLimiter, sanitizeInputs } from "./middleware/security";
import { responseCompression } from "./middleware/compression";
import { errorHandler, notFoundHandler } from "./middleware/error";
import { UPLOADS_PATH } from "./middleware/upload";
import v1Routes from "./routes";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("etag", "strong");
  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
        return callback(new Error("CORS origin not allowed"));
      },
      credentials: true,
    }),
  );

  if (!env.isTest) {
    app.use(pinoHttp({ logger }));
  }

  app.use(
    express.json({
      limit: "2mb",
      verify: (req, _res, buf) => {
        (req as express.Request).rawBody = buf;
      },
    }),
  );
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));
  app.use(cookieParser());
  app.use(responseCompression);
  app.use(apmMiddleware);
  app.use(sanitizeInputs);
  app.use("/api", apiRateLimiter);

  // Uploaded images with CDN-friendly cache headers
  app.use("/uploads", express.static(UPLOADS_PATH, { maxAge: "30d", immutable: true }));

  // OpenAPI / Swagger docs (disabled in production unless ENABLE_SWAGGER=true)
  if (!env.isProd || env.ENABLE_SWAGGER === "true") {
    app.get("/api/docs.json", (_req, res) => res.json(openApiSpec));
    app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
  }

  // Versioned REST API
  app.use("/api/v1", v1Routes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
