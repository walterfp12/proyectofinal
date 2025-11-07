import { Server as HttpServer } from 'node:http';
import { Server as SocketServer } from 'socket.io';
import { logger } from '../config/logger';
import { env } from '../config/env';

let io: SocketServer | null = null;

export const createSocketServer = (httpServer: HttpServer): SocketServer => {
  io = new SocketServer(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN.split(',').map(o => o.trim()),
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Cliente conectado: ${socket.id}`);

    socket.on('disconnect', () => {
      logger.info(`Cliente desconectado: ${socket.id}`);
    });
  });

  logger.info('Socket.IO inicializado');
  return io;
};

export const getSocketServer = (): SocketServer => {
  if (!io) {
    throw new Error('Socket.IO no ha sido inicializado');
  }
  return io;
};

export const getIO = getSocketServer;
