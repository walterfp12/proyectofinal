import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../libs/prisma';
import { authorize } from '../../middlewares/auth-guard';
import type { AppError } from '../../middlewares/error-handler';
import { StatusCodes } from 'http-status-codes';
import { getSocketServer } from '../../libs/socket';

const queuesRouter = Router();

const enqueueSchema = z.object({
  clinicId: z.string().uuid(),
  patientId: z.string().uuid(),
  priority: z.number().int().min(1).max(5).default(3),
  triageNotes: z.string().optional()
});

const updateStatusSchema = z.object({
  status: z.enum(['WAITING', 'CALLED', 'IN_CONSULTATION', 'COMPLETED', 'NO_SHOW', 'REASSIGNED']),
  notes: z.string().optional()
});

const reassignSchema = z.object({
  clinicId: z.string().uuid(),
  reason: z.string().min(5)
});

const buildError = (status: number, message: string): AppError => {
  const error = new Error(message) as AppError;
  error.statusCode = status;
  return error;
};

const emitQueueUpdate = async (clinicId: string): Promise<void> => {
  try {
    const io = getSocketServer();
    const queue = await prisma.queueEntry.findMany({
      where: { clinicId },
      include: {
        patient: true
      },
      orderBy: [
        { status: 'asc' },
        { priority: 'asc' },
        { createdAt: 'asc' }
      ]
    });

    io.emit('queue:update', { clinicId, queue });
  } catch (error) {
    // Socket opcional: no bloquear flujo si falla
    console.error('Socket emit error', error);
  }
};

queuesRouter.post('/enqueue', authorize(['TRIAGE', 'ADMIN']), async (req, res, next) => {
  const parsed = enqueueSchema.safeParse(req.body);

  if (!parsed.success) {
    next(buildError(StatusCodes.BAD_REQUEST, 'Datos de cola inválidos.'));
    return;
  }

  try {
    const clinic = await prisma.clinic.findFirst({
      where: { id: parsed.data.clinicId, isActive: true }
    });

    if (!clinic) {
      next(buildError(StatusCodes.NOT_FOUND, 'Clínica no encontrada.'));
      return;
    }

    const patient = await prisma.patient.findUnique({ where: { id: parsed.data.patientId } });
    if (!patient) {
      next(buildError(StatusCodes.NOT_FOUND, 'Paciente no encontrado.'));
      return;
    }

    const queueEntry = await prisma.queueEntry.create({
      data: {
        clinicId: clinic.id,
        patientId: patient.id,
        triageUserId: req.user?.id ?? null,
        priority: parsed.data.priority,
        triageNotes: parsed.data.triageNotes ?? null
      },
      include: {
        patient: true,
        clinic: true
      }
    });

    await emitQueueUpdate(clinic.id);

    res.status(StatusCodes.CREATED).json({ queueEntry });
  } catch (error) {
    next(error);
  }
});

queuesRouter.post('/:clinicId/next', authorize(['MEDIC', 'ADMIN']), async (req, res, next) => {
  const clinicId = req.params.clinicId;

  try {
    const clinic = await prisma.clinic.findFirst({ where: { id: clinicId, isActive: true } });
    if (!clinic) {
      next(buildError(StatusCodes.NOT_FOUND, 'Clínica no encontrada.'));
      return;
    }

    const nextEntry = await prisma.queueEntry.findFirst({
      where: {
        clinicId,
        status: 'WAITING'
      },
      orderBy: [
        { priority: 'asc' },
        { createdAt: 'asc' }
      ]
    });

    if (!nextEntry) {
      next(buildError(StatusCodes.NOT_FOUND, 'No hay pacientes en espera.'));
      return;
    }

    const updated = await prisma.queueEntry.update({
      where: { id: nextEntry.id },
      data: {
        status: 'CALLED',
        calledAt: new Date()
      },
      include: {
        patient: true
      }
    });

    await emitQueueUpdate(clinicId);

    res.json({ queueEntry: updated });
  } catch (error) {
    next(error);
  }
});

queuesRouter.post('/:queueEntryId/status', authorize(['MEDIC', 'ADMIN']), async (req, res, next) => {
  const parsed = updateStatusSchema.safeParse(req.body);

  if (!parsed.success) {
    next(buildError(StatusCodes.BAD_REQUEST, 'Estado inválido.'));
    return;
  }

  try {
    const queueEntry = await prisma.queueEntry.findUnique({
      where: { id: req.params.queueEntryId }
    });

    if (!queueEntry) {
      next(buildError(StatusCodes.NOT_FOUND, 'Turno no encontrado.'));
      return;
    }

    const data: Record<string, unknown> = {
      status: parsed.data.status
    };

    const now = new Date();
    if (parsed.data.status === 'IN_CONSULTATION') {
      data.attendedAt = now;
    }
    if (['COMPLETED', 'NO_SHOW'].includes(parsed.data.status)) {
      data.finishedAt = now;
    }
    if (parsed.data.notes) {
      data.triageNotes = parsed.data.notes;
    }

    const updated = await prisma.queueEntry.update({
      where: { id: queueEntry.id },
      data,
      include: {
        patient: true
      }
    });

    await emitQueueUpdate(queueEntry.clinicId);

    res.json({ queueEntry: updated });
  } catch (error) {
    next(error);
  }
});

queuesRouter.post('/:queueEntryId/reassign', authorize(['TRIAGE', 'ADMIN', 'MEDIC']), async (req, res, next) => {
  const parsed = reassignSchema.safeParse(req.body);

  if (!parsed.success) {
    next(buildError(StatusCodes.BAD_REQUEST, 'Datos de reasignación inválidos.'));
    return;
  }

  try {
    const queueEntry = await prisma.queueEntry.findUnique({
      where: { id: req.params.queueEntryId }
    });

    if (!queueEntry) {
      next(buildError(StatusCodes.NOT_FOUND, 'Turno no encontrado.'));
      return;
    }

    if (queueEntry.clinicId === parsed.data.clinicId) {
      next(buildError(StatusCodes.BAD_REQUEST, 'La clínica seleccionada es la misma.'));
      return;
    }

    const clinic = await prisma.clinic.findFirst({
      where: { id: parsed.data.clinicId, isActive: true }
    });

    if (!clinic) {
      next(buildError(StatusCodes.NOT_FOUND, 'Clínica destino no encontrada.'));
      return;
    }

    const updated = await prisma.queueEntry.update({
      where: { id: queueEntry.id },
      data: {
        clinicId: clinic.id,
        status: 'WAITING',
        reassignedAt: new Date(),
        reassignmentReason: parsed.data.reason,
        calledAt: null,
        attendedAt: null,
        finishedAt: null
      },
      include: {
        patient: true
      }
    });

    await emitQueueUpdate(queueEntry.clinicId);
    await emitQueueUpdate(clinic.id);

    res.json({ queueEntry: updated });
  } catch (error) {
    next(error);
  }
});

queuesRouter.get('/:clinicId', async (req, res, next) => {
  try {
    const clinic = await prisma.clinic.findFirst({ where: { id: req.params.clinicId } });
    if (!clinic) {
      next(buildError(StatusCodes.NOT_FOUND, 'Clínica no encontrada.'));
      return;
    }

    const queue = await prisma.queueEntry.findMany({
      where: { clinicId: clinic.id },
      include: {
        patient: true
      },
      orderBy: [
        { status: 'asc' },
        { priority: 'asc' },
        { createdAt: 'asc' }
      ]
    });

    res.json({ clinic, queue });
  } catch (error) {
    next(error);
  }
});

export { queuesRouter };
