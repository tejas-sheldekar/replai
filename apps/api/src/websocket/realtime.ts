/**
 * WebSocket / Socket.io Setup
 *
 * Provides real-time updates to the dashboard:
 * - New messages arriving in conversations
 * - Escalation alerts
 * - Conversation mode changes
 * - Agent activity (online/offline)
 *
 * Rooms are tenant-scoped: each connected client joins their tenant's room.
 */

import { Server as SocketIOServer } from 'socket.io';
import type { Server as HttpServer } from 'http';

let io: SocketIOServer | null = null;

export function setupWebSocket(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGINS?.split(',').map((o) => o.trim()) ?? ['http://localhost:3000'],
      credentials: true,
    },
    path: '/ws',
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Dashboard client connected: ${socket.id}`);

    // Client must join their tenant's room after connecting
    socket.on('join-tenant', (tenantId: string) => {
      socket.join(`tenant:${tenantId}`);
      console.log(`  → Client ${socket.id} joined room tenant:${tenantId}`);
    });

    // Client can join a specific conversation room for live updates
    socket.on('join-conversation', (conversationId: string) => {
      socket.join(`conversation:${conversationId}`);
    });

    socket.on('leave-conversation', (conversationId: string) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Dashboard client disconnected: ${socket.id}`);
    });
  });

  console.log('🔌 WebSocket server initialized on /ws');
  return io;
}

/** Get the Socket.io server instance (for emitting from other modules) */
export function getIO(): SocketIOServer | null {
  return io;
}

// ---------------------------------------------------------------------------
// Event Emitters (used by workers and services)
// ---------------------------------------------------------------------------

/** Emit a new message event to a conversation room */
export function emitNewMessage(conversationId: string, tenantId: string, message: unknown): void {
  io?.to(`conversation:${conversationId}`).emit('new-message', message);
  io?.to(`tenant:${tenantId}`).emit('conversation-updated', { conversationId });
}

/** Emit an escalation event to the tenant room */
export function emitEscalation(tenantId: string, escalation: unknown): void {
  io?.to(`tenant:${tenantId}`).emit('new-escalation', escalation);
}

/** Emit a mode change event */
export function emitModeChange(conversationId: string, tenantId: string, mode: string): void {
  io?.to(`conversation:${conversationId}`).emit('mode-changed', { mode });
  io?.to(`tenant:${tenantId}`).emit('conversation-updated', { conversationId });
}
