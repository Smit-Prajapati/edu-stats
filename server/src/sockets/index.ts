import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { env } from '../config/env';
import { verifyAccessToken } from '../modules/auth';

let io: Server | null = null;

/**
 * Authenticated realtime channel. Clients connect with `auth: { token: <access token> }` and are
 * placed in a per-school room, so events can never cross tenants.
 * Unauthenticated smartboard display sockets will use their own namespace (Phase 4).
 */
export function initSockets(httpServer: HttpServer): Server {
  io = new Server(httpServer, { cors: { origin: env.CLIENT_ORIGIN, credentials: true } });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (typeof token !== 'string') return next(new Error('unauthorized'));
      const auth = verifyAccessToken(token);
      socket.data.auth = auth;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const schoolId = socket.data.auth?.schoolId;
    if (schoolId) void socket.join(`school:${schoolId}`);
  });

  return io;
}

export function getIo(): Server {
  if (!io) throw new Error('Socket.IO has not been initialised.');
  return io;
}
