import { Request, Response, NextFunction } from "express";
import { HydratedDocument } from "mongoose";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import { verifyToken } from "../utils/jwt";
import { IUser, IUserMethods, User } from "../models/User";

export const resolveAuthenticatedUser = async (
  authorization: string | undefined
): Promise<HydratedDocument<IUser, IUserMethods>> => {
  if (!authorization) {
    throw new AppError("Authentication required. Please log in.", 401);
  }

  const match = /^Bearer ([^\s]+)$/.exec(authorization);

  if (!match) {
    throw new AppError("Authentication required. Please log in.", 401);
  }

  const payload = verifyToken(match[1]);
  const user = await User.findById(payload.id);

  if (!user) {
    throw new AppError("Authentication required. Please log in.", 401);
  }

  if (!user.isActive) {
    throw new AppError(
      "Your account has been deactivated. Please contact support.",
      403
    );
  }

  if ((payload.tv ?? 0) !== user.tokenVersion) {
    throw new AppError("Session has ended. Please log in again.", 401);
  }

  if (
    user.passwordChangedAt &&
    Math.floor(user.passwordChangedAt.getTime() / 1000) > (payload.iat ?? 0)
  ) {
    throw new AppError(
      "Password was recently changed. Please log in again.",
      401
    );
  }

  return user;
};

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    req.user = await resolveAuthenticatedUser(req.headers.authorization);
    next();
  }
);

export const optionalAuth = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.headers.authorization) {
      return next();
    }

    req.user = await resolveAuthenticatedUser(req.headers.authorization);
    next();
  }
);
