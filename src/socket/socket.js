import { io } from 'socket.io-client';

export const socket = io('http://localhost:3000', {
  autoConnect: false,
});

export function connect(token) {
  socket.auth = { token };
  socket.connect();
}

export function disconnect() {
  socket.disconnect();
}
