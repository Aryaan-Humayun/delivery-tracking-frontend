import { io } from 'socket.io-client';

export const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:3000', {
  autoConnect: false,
});

export function connect(token) {
  socket.auth = { token };
  socket.connect();
}

export function disconnect() {
  socket.disconnect();
}
