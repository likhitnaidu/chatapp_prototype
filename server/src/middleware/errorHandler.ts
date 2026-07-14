import type { Request, Response, NextFunction } from "express";
import { ValidationError as ChatValidationError, NotFoundError, ForbiddenError } from "../services/ChatService.js";
import { ValidationError as AuthValidationError } from "../services/AuthService.js";

/**
 * One place to convert thrown domain errors into HTTP responses.
 * Controllers just call services and forward to next(err) on catch —
 * they never decide status codes themselves. This keeps controllers
 * thin and means adding a new error type only requires one edit, here.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ChatValidationError || err instanceof AuthValidationError) {
    return res.status(400).json({ error: err.message });
  }
  if (err instanceof NotFoundError) {
    return res.status(404).json({ error: err.message });
  }
  if (err instanceof ForbiddenError) {
    return res.status(403).json({ error: err.message });
  }

  console.error("Unhandled error:", err);
  return res.status(500).json({ error: "Internal server error." });
}
