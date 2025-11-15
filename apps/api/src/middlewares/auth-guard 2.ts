import type { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { verifyAccessToken } from '../utils/tokens';
import { prisma } from '../libs/prisma';
import type { AppError } from './error-handler';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
}

const buildError = (status: number, message: string): AppError => {
  const error = new Error(message) as AppError;
  error.statusCode = status;
  return error;
};

export const authenticate = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    next(buildError(StatusCodes.UNAUTHORIZED, 'Token de autenticación requerido.'));
    return;
  }

  const token = authHeader.substring(7);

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
        role: true
      }
    });

    if (user == null) {
      next(buildError(StatusCodes.UNAUTHORIZED, 'Usuario no autorizado o inactivo.'));
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role
    };

    next();
  } catch (error) {
    next(buildError(StatusCodes.UNAUTHORIZED, 'Token inválido o expirado.'));
  }
};

export const authorize = (roles: string[] = []): ((req: Request, res: Response, next: NextFunction) => void) => {
  const allowed = new Set(roles);

  return (req, _res, next) => {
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
};
