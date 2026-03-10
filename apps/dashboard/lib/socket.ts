/**
 * Socket.io Client
 *
 * Connects to the API server's WebSocket for real-time dashboard updates.
 */

import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      path: '/ws',
      transports: ['websocket'],
      autoConnect: false,
    });
  }
  return socket;
}

export function connectSocket(tenantId: string): Socket {
  const s = getSocket();
  if (!s.connected) {
    s.connect();
    s.emit('join-tenant', tenantId);
  }
  return s;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
