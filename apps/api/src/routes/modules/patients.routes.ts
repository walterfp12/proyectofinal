import { Router } from 'express';
import { prisma } from '../../libs/prisma';
import { authorize } from '../../middlewares/auth-guard';
import { z } from 'zod';
import { StatusCodes } from 'http-status-codes';
import type { AppError } from '../../middlewares/error-handler';

const patientsRouter = Router();

const patientSchema = z.object({
  documentId: z.string().min(4).max(50).optional(),
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  birthDate: z.string().datetime().optional(),
  phoneNumber: z.string().optional(),
  email: z.string().email().optional()
});

const buildError = (status: number, message: string): AppError => {
  const error = new Error(message) as AppError;
  error.statusCode = status;
  return error;
};

patientsRouter.get('/', async (req, res, next) => {
  const search = req.query.search?.toString().trim();

  try {
    const patients = await prisma.patient.findMany({
      where: search
        ? {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { documentId: { contains: search, mode: 'insensitive' } }
            ]
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    res.json({ patients });
  } catch (error) {
    next(error);
  }
});

patientsRouter.post('/', authorize(['TRIAGE', 'ADMIN']), async (req, res, next) => {
  const parsed = patientSchema.safeParse(req.body);

  if (!parsed.success) {
    next(buildError(StatusCodes.BAD_REQUEST, 'Datos de paciente inválidos.'));
    return;
  }

  try {
    const patient = await prisma.patient.create({
      data: parsed.data
    });

    res.status(StatusCodes.CREATED).json({ patient });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      next(buildError(StatusCodes.CONFLICT, 'El paciente ya existe.'));
      return;
    }
    next(error);
  }
});

const isUniqueConstraintError = (error: unknown): error is { code: string } =>
  typeof error === 'object' &&
  error != null &&
  'code' in error &&
  (error as { code?: string }).code === 'P2002';

patientsRouter.get('/:id', async (req, res, next) => {
  try {
    const patient = await prisma.patient.findUnique({ where: { id: req.params.id } });

    if (!patient) {
      next(buildError(StatusCodes.NOT_FOUND, 'Paciente no encontrado.'));
      return;
    }

    res.json({ patient });
  } catch (error) {
    next(error);
  }
});

patientsRouter.patch('/:id', authorize(['TRIAGE', 'ADMIN']), async (req, res, next) => {
  const parsed = patientSchema.partial().safeParse(req.body);

  if (!parsed.success) {
    next(buildError(StatusCodes.BAD_REQUEST, 'Datos de paciente inválidos.'));
    return;
  }

  try {
    const patient = await prisma.patient.update({
      where: { id: req.params.id },
      data: parsed.data
    });

    res.json({ patient });
  } catch (error) {
    next(error);
  }
});

export { patientsRouter };
