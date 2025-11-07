import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { parseDurationToMs } from './duration';

type UserRole = 'ADMIN' | 'TRIAGE' | 'MEDIC' | 'DISPLAY';

interface TokenUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: string;
}

export interface DecodedAccessToken extends AccessTokenPayload {
  iat: number;
  exp: number;
}

const accessTokenTtlMs = parseDurationToMs(env.JWT_EXPIRES_IN);
const refreshTokenTtlMs = parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN);

export const generateAccessToken = (user: TokenUser): string => {
  const payload: AccessTokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role
  };

  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: Math.floor(accessTokenTtlMs / 1000)
  });
};

export const verifyAccessToken = (token: string): DecodedAccessToken => {
  return jwt.verify(token, env.JWT_SECRET) as DecodedAccessToken;
};

interface RefreshTokenParts {
  id: string;
  value: string;
}

export const createRefreshToken = async (): Promise<{
  token: string;
  tokenId: string;
  hashedToken: string;
  expiresAt: Date;
}> => {
  const tokenId = crypto.randomUUID();
  const rawToken = crypto.randomBytes(48).toString('hex');
  const hashedToken = await bcrypt.hash(rawToken, 10);
  const expiresAt = new Date(Date.now() + refreshTokenTtlMs);

  return {
    token: `${tokenId}.${rawToken}`,
    tokenId,
    hashedToken,
    expiresAt
  };
};

export const splitRefreshToken = (token: string): RefreshTokenParts | null => {
  const [id, value] = token.split('.');
  if (!id || !value) return null;
  return { id, value };
};

export const compareRefreshToken = async (plain: string, hashed: string): Promise<boolean> => {
  return bcrypt.compare(plain, hashed);
};
