import express from 'express';
import { StatusCodes } from 'http-status-codes';
import { env } from './config/env';
import router from './routes';
import { errorHandler, type AppError } from './middlewares/error-handler';
import { corsMiddleware } from './middlewares/cors';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(corsMiddleware);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: env.APP_NAME,
    timestamp: new Date().toISOString()
  });
});

app.use('/api/v1', router);

app.use((_req, _res, next) => {
  const error = new Error('Recurso no encontrado') as AppError;
  error.statusCode = StatusCodes.NOT_FOUND;
  next(error);
});

app.use(errorHandler);

export default app;
