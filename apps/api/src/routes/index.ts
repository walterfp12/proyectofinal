import { Router } from 'express';
import { authRouter } from './modules/auth.routes';
import { clinicsRouter } from './modules/clinics.routes';
import { patientsRouter } from './modules/patients.routes';
import { queuesRouter } from './modules/queues.routes';
import { authenticate } from '../middlewares/auth-guard';

const router = Router();

router.use('/auth', authRouter);
router.use(authenticate);
router.use('/clinics', clinicsRouter);
router.use('/patients', patientsRouter);
router.use('/queues', queuesRouter);

export default router;
