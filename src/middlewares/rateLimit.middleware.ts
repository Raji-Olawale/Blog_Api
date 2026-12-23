import { rateLimit } from "express-rate-limit";
import { env } from "../config/env";
import { rateLimitConfig } from "../config/rateLimit";

const createLimiter = (windowMs: number, limit: number, message: string) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.nodeEnv === "test",
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message,
      });
    },
  });

export const generalLimiter = createLimiter(
  rateLimitConfig.general.windowMs,
  rateLimitConfig.general.limit,
  "Too many requests. Please try again later."
);

export const loginLimiter = createLimiter(
  rateLimitConfig.login.windowMs,
  rateLimitConfig.login.limit,
  "Too many login attempts. Please try again later."
);

export const registerLimiter = createLimiter(
  rateLimitConfig.register.windowMs,
  rateLimitConfig.register.limit,
  "Too many registration attempts. Please try again later."
);

export const passwordLimiter = createLimiter(
  rateLimitConfig.password.windowMs,
  rateLimitConfig.password.limit,
  "Too many password change attempts. Please try again later."
);
