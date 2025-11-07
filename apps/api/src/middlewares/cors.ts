import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

const allowedOrigins = env.CORS_ORIGIN.split(',').map((origin) => origin.trim());
const allowAll = allowedOrigins.includes('*');

export const corsMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const requestOrigin = req.headers.origin;

  if (requestOrigin && (allowAll || allowedOrigins.includes(requestOrigin))) {
    res.header('Access-Control-Allow-Origin', requestOrigin);
  }

  res.header('Vary', 'Origin');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header(
    'Access-Control-Allow-Methods',
    'GET,POST,PUT,PATCH,DELETE,OPTIONS'
  );
  res.header(
    'Access-Control-Allow-Headers',
    req.headers['access-control-request-headers'] ?? 'Content-Type, Authorization'
  );

  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }

  next();
};
