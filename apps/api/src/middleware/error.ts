import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AppError } from "../utils/errors";
import { captureException } from "../config/monitoring";
import { env } from "../config/env";

export function notFoundHandler(req: Request, res: Response) {
  return res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      success: false,
      error: { code: "INVALID_ID", message: `Invalid identifier for ${err.path}` },
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(422).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: err.message },
    });
  }

  const mongoErr = err as { code?: number; keyPattern?: Record<string, unknown> };
  if (mongoErr?.code === 11000) {
    const field = Object.keys(mongoErr.keyPattern ?? {})[0] ?? "field";
    return res.status(409).json({
      success: false,
      error: { code: "DUPLICATE_RESOURCE", message: `A record with that ${field} already exists` },
    });
  }

  captureException(err, { path: req.originalUrl, method: req.method, userId: req.user?.id });
  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: env.isProd ? "Something went wrong. Please try again later." : (err as Error)?.message || "Internal error",
    },
  });
}
