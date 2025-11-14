import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';
const SOCKET_URL = API_BASE.replace(/\/?api$/, '');

export const useSocket = (register: (socket: Socket) => void) => {
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (!user) return undefined;
    const socket = io(SOCKET_URL, { auth: { userId: user.id } });
    socket.emit('join:user', user.id);
    register(socket);
    return () => {
      socket.disconnect();
    };
  }, [user, register]);
};
