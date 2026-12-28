export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, code = "APP_ERROR", details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const Errors = {
  badRequest: (msg: string, details?: unknown) => new AppError(400, msg, "BAD_REQUEST", details),
  unauthorized: (msg = "Authentication required") => new AppError(401, msg, "UNAUTHORIZED"),
  forbidden: (msg = "Insufficient permissions") => new AppError(403, msg, "FORBIDDEN"),
  notFound: (msg = "Resource not found") => new AppError(404, msg, "NOT_FOUND"),
  conflict: (msg: string) => new AppError(409, msg, "CONFLICT"),
  unprocessable: (msg: string, details?: unknown) => new AppError(422, msg, "VALIDATION_ERROR", details),
  serviceUnavailable: (msg: string) => new AppError(503, msg, "SERVICE_UNAVAILABLE"),
};
