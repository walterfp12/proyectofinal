import { Router } from 'express';
import { z } from 'zod';
import { StatusCodes } from 'http-status-codes';
import { prisma } from '../../libs/prisma';
import { authorize } from '../../middlewares/auth-guard';
import type { AppError } from '../../middlewares/error-handler';

const clinicsRouter = Router();

const clinicSchema = z.object({
  name: z.string().min(3, 'El nombre es obligatorio.'),
  description: z.string().max(500).optional(),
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
      where: { isActive: true },
      orderBy: { name: 'asc' }
    });

    res.json({ clinics });
  } catch (error) {
    next(error);
  }
});

clinicsRouter.get('/:id', async (req, res, next) => {
  try {
    const clinic = await prisma.clinic.findUnique({
      where: { id: req.params.id }
    });

    if (!clinic || clinic.isActive === false) {
      next(buildError(StatusCodes.NOT_FOUND, 'Clínica no encontrada.'));
      return;
    }

    res.json({ clinic });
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
      data: {
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        isActive: parsed.data.isActive ?? true
      }
    });

    res.status(StatusCodes.CREATED).json({ clinic });
  } catch (error) {
    next(error);
  }
});

clinicsRouter.patch('/:id', authorize(['ADMIN']), async (req, res, next) => {
  const parsed = clinicSchema.partial().safeParse(req.body);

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
