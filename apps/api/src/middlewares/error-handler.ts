import type { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { logger } from '../config/logger';

export interface AppError extends Error {
  statusCode?: number;
  details?: Record<string, unknown>;
}

// Middleware centralizado para gestionar errores de forma consistente
export const errorHandler = (
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('[ERROR HANDLER CALLED]', err.message, err.stack);
  const status = err.statusCode ?? StatusCodes.INTERNAL_SERVER_ERROR;

  logger.error(err.message, err.details ?? {}, err.stack);

  res.status(status).json({
    status: 'error',
    message: status === StatusCodes.INTERNAL_SERVER_ERROR
      ? 'Ha ocurrido un error inesperado.'
      : err.message,
    details: err.details ?? undefined
  });
};
