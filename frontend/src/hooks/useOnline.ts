import { useState, useEffect, useCallback } from 'react';

import { processQueue, getQueue } from '../api/sync';

export function useOnline() {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [queueLength, setQueueLength] = useState<number>(0);

  const updateQueueLength = useCallback(async () => {
    try {
      const queue = await getQueue();
      setQueueLength(queue.length);
    } catch {
      setQueueLength(0);
    }
  }, []);

  const checkConnection = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/auth/me', {
        method: 'HEAD',
        cache: 'no-cache',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setIsOnline(response.ok || response.status === 401);
      await updateQueueLength();
    } catch {
      setIsOnline(false);
      setQueueLength(0);
    }
    setLastChecked(new Date());
  }, [updateQueueLength]);

  useEffect(() => {
    const handleOnline = async () => {
      await checkConnection();
      void processQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
      setLastChecked(new Date());
      setQueueLength(0);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [checkConnection]);

  // Update queue length periodically
  useEffect(() => {
    updateQueueLength();
    const interval = setInterval(updateQueueLength, 5000);
    return () => clearInterval(interval);
  }, [updateQueueLength]);

  return { isOnline, lastChecked, checkConnection, setIsOnline, queueLength };
}
