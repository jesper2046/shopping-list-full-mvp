import { useState, useEffect, useCallback } from 'react';

import { processQueue } from '../api/sync';

export function useOnline() {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [queueLength, setQueueLength] = useState<number>(0);

  const checkConnection = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/auth/me', {
        method: 'HEAD',
        cache: 'no-cache',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setIsOnline(response.ok || response.status === 401);
    } catch {
      setIsOnline(false);
    }
    setLastChecked(new Date());
  }, []);

  useEffect(() => {
    const handleOnline = async () => {
      await checkConnection();
      void processQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
      setLastChecked(new Date());
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [checkConnection]);

  return { isOnline, lastChecked, checkConnection, setIsOnline, queueLength };
}
