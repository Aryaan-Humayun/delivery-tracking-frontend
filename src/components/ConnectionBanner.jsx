import { useEffect, useState } from 'react';
import { socket } from '../socket/socket';

export function ConnectionBanner() {
  const [connected, setConnected] = useState(socket.connected);
  const [everConnected, setEverConnected] = useState(socket.connected);

  useEffect(() => {
    function handleConnect() {
      setConnected(true);
      setEverConnected(true);
    }
    function handleDisconnect() {
      setConnected(false);
    }

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
    };
  }, []);

  // Only warn about a real, post-connection drop - not the brief window
  // while the very first handshake is still in flight after login.
  if (connected || !everConnected) return null;

  return (
    <div className="border-b border-warning/30 bg-warning/10 px-4 py-2 text-center text-sm font-medium text-warning">
      Reconnecting...
    </div>
  );
}
