import type { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { verifyAccessToken } from '../utils/tokens';
import { prisma } from '../libs/prisma';
import type { AppError } from './error-handler';

export type UserRole = 'ADMIN' | 'TRIAGE' | 'MEDIC' | 'DISPLAY';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
}

const buildError = (status: number, message: string): AppError => {
  const error = new Error(message) as AppError;
  error.statusCode = status;
  return error;
};

const extractBearerToken = (header?: string | null): string | null => {
  if (!header) return null;
  const [scheme, credentials] = header.split(' ');
  if (!credentials || scheme.toLowerCase() !== 'bearer') return null;
  return credentials;
};

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const token = extractBearerToken(req.headers.authorization);

  if (!token) {
    next(buildError(StatusCodes.UNAUTHORIZED, 'Token de autenticación requerido.'));
    return;
  }

  try {
    const payload = verifyAccessToken(token);

    const user = await prisma.user.findFirst({
      where: {
        id: payload.sub,
        isActive: true
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true
      }
    });

    if (!user) {
      next(buildError(StatusCodes.UNAUTHORIZED, 'Usuario no autorizado o inactivo.'));
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role as UserRole,
      fullName: `${user.firstName} ${user.lastName}`.trim()
    };

    next();
  } catch (error) {
    console.error('[AUTH] Error al validar token', error);
    next(buildError(StatusCodes.UNAUTHORIZED, 'Token inválido o expirado.'));
  }
};

export const authorize =
  (roles: UserRole[] = []) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const allowed = new Set(roles);
    const user = req.user;

    if (!user) {
      next(buildError(StatusCodes.UNAUTHORIZED, 'No autenticado.'));
      return;
    }

    if (allowed.size > 0 && !allowed.has(user.role)) {
      next(buildError(StatusCodes.FORBIDDEN, 'No cuenta con permisos para esta operación.'));
      return;
    }

    next();
  };
