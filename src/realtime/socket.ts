import type { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { env } from '../config/env';
import { verifyToken } from '../utils/jwt';

let io: SocketIOServer | null = null;

const corsOrigin =
  env.corsOrigin === '*'
    ? true
    : env.corsOrigin.split(',').map((origin) => origin.trim());

/**
 * Sets up Socket.IO on top of the existing HTTP server. Each authenticated socket
 * joins a "room" named after its own userId, so we can later push an event to a
 * specific user (across all their open tabs/devices) with io.to(userId).emit(...)
 * without tracking individual socket ids ourselves.
 */
export function initSocket(httpServer: HttpServer) {
  io = new SocketIOServer(httpServer, {
    cors: { origin: corsOrigin },
  });

  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const payload = verifyToken(token);
      socket.data.userId = payload.userId;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = socket.data.userId as string;
    socket.join(userId);
    console.log(`Socket connected for user ${userId}`);
  });

  return io;
}

/** Fire-and-forget: emits to a user's room if they currently have a live connection. No-op otherwise. */
export function emitToUser(userId: string, event: string, payload: unknown) {
  if (!io) return;
  io.to(userId).emit(event, payload);
}
