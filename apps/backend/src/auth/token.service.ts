import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../utils/env";
import crypto from "crypto";

export function generateAccessToken(userId: string): string {
  return jwt.sign(
    {
      userId,
      expiry: Date.now() + (Number(env.ACCESS_TOKEN_HOURS_TO_EXPIRY) * 60 * 60 * 1000),
    },
    env.JWT_SECRET,
  );
}

export function generateRefreshToken(): string {
  return crypto.randomBytes(32).toString("base64");
}

export function hashRefreshToken(refreshToken: string): string {
  return crypto.createHash("sha-256").update(refreshToken).digest("hex");
}

export function refreshTokenExpiresAt(): Date {
  const expiresAt = new Date();
  expiresAt.setDate(
    expiresAt.getDate() + Number(env.REFRESH_TOKEN_DAYS_TO_EXPIRY),
  );

  return expiresAt;
}

export function accessTokenExpiresAt(): Date {
  return new Date(
    Date.now() + Number(env.ACCESS_TOKEN_HOURS_TO_EXPIRY) * 60 * 60 * 1000,
  );
}
