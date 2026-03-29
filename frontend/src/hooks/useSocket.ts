import { useEffect, useState } from 'react';
import socket from '@/lib/socket';
import { useUserStore } from '@/stores/userStore';

export const useSocket = () => {
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const user = useUserStore((s) => s.user);

  useEffect(() => {
    socket.connect();

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);
    const onTyping = (user: string) => setTypingUsers((prev) => [...new Set([...prev, user])]);
    const onStopTyping = (user: string) => setTypingUsers((prev) => prev.filter((u) => u !== user));

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('typing', onTyping);
    socket.on('stopTyping', onStopTyping);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('typing', onTyping);
      socket.off('stopTyping', onStopTyping);
    };
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    socket.emit('join_user', { userId: user.id });
    return () => {
      socket.emit('leave_user');
    };
  }, [user?.id]);

  const startTyping = (room: string) => socket.emit('typing', room);
  const stopTyping = (room: string) => socket.emit('stopTyping', room);

  return { socket, isConnected, typingUsers, startTyping, stopTyping };
};
