import { Router } from 'express';
import { prisma } from '../../libs/prisma';
import { authorize } from '../../middlewares/auth-guard';
import { z } from 'zod';
import { StatusCodes } from 'http-status-codes';
import type { AppError } from '../../middlewares/error-handler';

const clinicsRouter = Router();

const clinicSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  priorityLevels: z.number().int().min(1).max(5).optional(),
  isActive: z.boolean().optional()
});

const buildError = (status: number, message: string): AppError => {
  const error = new Error(message) as AppError;
  error.statusCode = status;
  return error;
};

clinicsRouter.get('/', async (_req, res, next) => {
  try {
    const clinics = await prisma.clinic.findMany({
      orderBy: { name: 'asc' }
    });

    res.json({ clinics });
  } catch (error) {
    next(error);
  }
});

clinicsRouter.post('/', authorize(['ADMIN']), async (req, res, next) => {
  const parsed = clinicSchema.safeParse(req.body);

  if (!parsed.success) {
    next(buildError(StatusCodes.BAD_REQUEST, 'Datos de clínica inválidos.'));
    return;
  }

  try {
    const clinic = await prisma.clinic.create({
      data: parsed.data
    });

    res.status(StatusCodes.CREATED).json({ clinic });
  } catch (error) {
    next(error);
  }
});

clinicsRouter.put('/:id', authorize(['ADMIN']), async (req, res, next) => {
  const parsed = clinicSchema.safeParse(req.body);

  if (!parsed.success) {
    next(buildError(StatusCodes.BAD_REQUEST, 'Datos de clínica inválidos.'));
    return;
  }

  try {
    const clinic = await prisma.clinic.update({
      where: { id: req.params.id },
      data: parsed.data
    });

    res.json({ clinic });
  } catch (error) {
    next(error);
  }
});

clinicsRouter.delete('/:id', authorize(['ADMIN']), async (req, res, next) => {
  try {
    await prisma.clinic.update({
      where: { id: req.params.id },
      data: { isActive: false }
    });

    res.status(StatusCodes.NO_CONTENT).send();
  } catch (error) {
    next(error);
  }
});

export { clinicsRouter };
