import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";

export interface TokenPayload {
  id: string;
  iat?: number;
  tv?: number;
}

export const signToken = (userId: string, tokenVersion: number): string => {
  const payload: TokenPayload = { id: userId, tv: tokenVersion };

  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
  });
};

export const verifyToken = (token: string): TokenPayload => {
  return jwt.verify(token, env.jwtSecret) as TokenPayload;
};