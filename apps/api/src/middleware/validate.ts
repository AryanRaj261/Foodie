import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";
import { Errors } from "../utils/errors";

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(Errors.unprocessable("Invalid request payload", parsed.error.flatten().fieldErrors));
    }
    req.body = parsed.data;
    return next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return next(Errors.unprocessable("Invalid query parameters", parsed.error.flatten().fieldErrors));
    }
    Object.assign(req.query, parsed.data);
    return next();
  };
}
