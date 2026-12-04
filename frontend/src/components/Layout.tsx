import { useOnline } from '../hooks/useOnline';
import { OfflineBanner } from './OfflineBanner';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { isOnline, queueLength } = useOnline();

  return (
    <>
      <OfflineBanner isOnline={isOnline} queueLength={queueLength} />
      {children}
    </>
  );
}