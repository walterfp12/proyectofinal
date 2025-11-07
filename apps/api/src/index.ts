import http from 'node:http';
import app from './app';
import { createSocketServer } from './libs/socket';
import { env } from './config/env';
import { logger } from './config/logger';

const server = http.createServer(app);
createSocketServer(server);

const port = env.PORT;

console.log('[STARTUP] Server starting on port', port);
console.log('[STARTUP] Database URL:', env.DATABASE_URL.substring(0, 50));

server.listen(port, () => {
  logger.info(`🚀 ${env.APP_NAME} escuchando en http://localhost:${port}`);
  console.log('[STARTUP] Server is ready!');
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM recibido, cerrando servidor...');
  server.close(() => {
    logger.info('Servidor cerrado correctamente');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT recibido, cerrando servidor...');
  server.close(() => {
    logger.info('Servidor cerrado correctamente');
    process.exit(0);
  });
});
