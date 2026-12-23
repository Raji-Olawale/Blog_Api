import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";
import { env } from "../config/env";
import { TokenExpiredError, JsonWebTokenError } from "jsonwebtoken";

// 404 handler: runs when no route matched
export const notFound = (req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

// Global error handler: Express knows it is one because it has 4 parameters
export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  let statusCode = 500;
  let message = "Something went wrong";

  if (err instanceof AppError) {
    // Errors we threw on purpose
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof TokenExpiredError) {
    statusCode = 401;
    message = "Your session has expired. Please log in again.";
  } else if (err instanceof JsonWebTokenError) {
    statusCode = 401;
    message = "Invalid token. Please log in again.";
  } else if (err.name === "ValidationError") {
    // Mongoose: required field missing, etc.
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e: any) => e.message)
      .join(", ");
  } else if (err.name === "CastError") {
    // Mongoose: invalid ObjectId
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    // MongoDB: duplicate unique field (email, slug, like)
    statusCode = 409;
    const field = Object.keys(err.keyValue ?? {})[0] ?? "field";
    message = `Duplicate value for ${field}`;
  } else if (err.type === "entity.parse.failed") {
    // Bad JSON in the request body
    statusCode = 400;
    message = "Invalid JSON in request body";
  } else if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body is too large";
  }

  // Log the real error on the server, so YOU can debug it
  if (statusCode === 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Stack trace only while developing, never in production
    ...(env.nodeEnv === "development" && { stack: err.stack }),
  });
};