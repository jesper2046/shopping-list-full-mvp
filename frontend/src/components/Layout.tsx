import { useState, useEffect } from 'react';
import { useOnline } from '../hooks/useOnline';
import { OfflineBanner } from './OfflineBanner';
import { UpdatePrompt } from './UpdatePrompt';
import { promptUpdate, onUpdateReady } from '../pwa';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { isOnline, queueLength } = useOnline();
  const [updateReg, setUpdateReg] = useState<ServiceWorkerRegistration | null>(null);

  const handleUpdate = async () => {
    if (updateReg) {
      await promptUpdate(updateReg);
      window.location.reload();
    }
  };

  const handleDismiss = () => {
    setUpdateReg(null);
  };

  useEffect(() => {
    onUpdateReady((registration) => {
      if (registration.waiting) {
        setUpdateReg(registration);
      }
    });

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg?.waiting) {
        setUpdateReg(reg);
      }
    });
  }, []);

  return (
    <>
      <OfflineBanner isOnline={isOnline} queueLength={queueLength} />
      {children}
      {updateReg && <UpdatePrompt onUpdate={handleUpdate} onDismiss={handleDismiss} />}
    </>
  );
}