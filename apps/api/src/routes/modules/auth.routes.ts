import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../../libs/prisma';
import { createRefreshToken, generateAccessToken, splitRefreshToken, compareRefreshToken } from '../../utils/tokens';
import { StatusCodes } from 'http-status-codes';
import type { AppError } from '../../middlewares/error-handler';
import { authenticate } from '../../middlewares/auth-guard';

console.log('[MODULE] auth.routes.ts is being loaded');

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

const refreshSchema = z.object({
  refreshToken: z.string().min(10)
});

const buildError = (status: number, message: string): AppError => {
  const error = new Error(message) as AppError;
  error.statusCode = status;
  return error;
};

const sanitizeUser = (user: { id: string; firstName: string; lastName: string; email: string; role: string }) => ({
  id: user.id,
  email: user.email,
  fullName: `${user.firstName} ${user.lastName}`.trim(),
  role: user.role
});

const revokeRefreshToken = async (id: string): Promise<void> => {
  await prisma.refreshToken.updateMany({
    where: { id },
    data: { revoked: true }
  });
};

const authRouter = Router();

authRouter.post('/login', async (req, res, next) => {
  console.log('[DEBUG] Login attempt for:', req.body.email);
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    console.log('[DEBUG] Validation failed:', parsed.error);
    next(buildError(StatusCodes.BAD_REQUEST, 'Credenciales inválidas.'));
    return;
  }

  const { email, password } = parsed.data;

  try {
    console.log('[DEBUG] Looking for user:', email);
    const user = await prisma.user.findFirst({
      where: { email, isActive: true }
    });

    if (user == null) {
      console.log('[DEBUG] User not found');
      next(buildError(StatusCodes.UNAUTHORIZED, 'Correo o contraseña incorrectos.'));
      return;
    }

    console.log('[DEBUG] User found, checking password');
    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      console.log('[DEBUG] Invalid password');
      next(buildError(StatusCodes.UNAUTHORIZED, 'Correo o contraseña incorrectos.'));
      return;
    }

    console.log('[DEBUG] Password valid, generating tokens');
    // Revocar tokens caducados
    await prisma.refreshToken.updateMany({
      where: {
        userId: user.id,
        revoked: false,
        expiresAt: { lt: new Date() }
      },
      data: { revoked: true }
    });

    const accessToken = generateAccessToken({
      id: user.id,
      email: user.email,
      role: user.role as 'ADMIN' | 'TRIAGE' | 'MEDIC' | 'DISPLAY'
    });
    const refresh = await createRefreshToken();

    await prisma.refreshToken.create({
      data: {
        id: refresh.tokenId,
        token: refresh.hashedToken,
        userId: user.id,
        expiresAt: refresh.expiresAt
      }
    });

    console.log('[DEBUG] Login successful');
    res.json({
      accessToken,
      refreshToken: refresh.token,
      user: sanitizeUser(user)
    });
  } catch (error) {
    console.error('[DEBUG] Error in login:', error);
    next(error);
  }
});

authRouter.post('/refresh', async (req, res, next) => {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) {
    next(buildError(StatusCodes.BAD_REQUEST, 'Refresh token requerido.'));
    return;
  }

  const parts = splitRefreshToken(parsed.data.refreshToken);
  if (!parts) {
    next(buildError(StatusCodes.BAD_REQUEST, 'Formato de refresh token no válido.'));
    return;
  }

  try {
    const stored = await prisma.refreshToken.findUnique({ where: { id: parts.id } });

    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      next(buildError(StatusCodes.UNAUTHORIZED, 'Refresh token inválido o expirado.'));
      return;
    }

    const matches = await compareRefreshToken(parts.value, stored.token);
    if (!matches) {
      await revokeRefreshToken(stored.id);
      next(buildError(StatusCodes.UNAUTHORIZED, 'Refresh token inválido.'));
      return;
    }

    const user = await prisma.user.findFirst({
      where: { id: stored.userId, isActive: true }
    });

    if (user == null) {
      await revokeRefreshToken(stored.id);
      next(buildError(StatusCodes.UNAUTHORIZED, 'Usuario no encontrado o inactivo.'));
      return;
    }

    await revokeRefreshToken(stored.id);

    const accessToken = generateAccessToken({
      id: user.id,
      email: user.email,
      role: user.role as 'ADMIN' | 'TRIAGE' | 'MEDIC' | 'DISPLAY'
    });
    const refresh = await createRefreshToken();

    await prisma.refreshToken.create({
      data: {
        id: refresh.tokenId,
        token: refresh.hashedToken,
        userId: user.id,
        expiresAt: refresh.expiresAt
      }
    });

    res.json({
      accessToken,
      refreshToken: refresh.token,
      user: sanitizeUser(user)
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  const parsed = refreshSchema.safeParse(req.body);

  if (!parsed.success) {
    next(buildError(StatusCodes.BAD_REQUEST, 'Refresh token requerido.'));
    return;
  }

  const parts = splitRefreshToken(parsed.data.refreshToken);
  if (!parts) {
    next(buildError(StatusCodes.BAD_REQUEST, 'Formato de refresh token no válido.'));
    return;
  }

  try {
    await revokeRefreshToken(parts.id);
    res.status(StatusCodes.NO_CONTENT).send();
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user?.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true
      }
    });

    if (!user) {
      next(buildError(StatusCodes.NOT_FOUND, 'Usuario no encontrado.'));
      return;
    }

    res.json({ user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
});

export { authRouter };
