import { useEffect, useState } from 'react';

export function OfflineBanner({ isOnline, queueLength }: { isOnline: boolean; queueLength: number }) {
  const [dismissed, setDismissed] = useState(false);

  if (isOnline || dismissed) return null;

  return (
    <div className="bg-amber-600 text-white px-4 py-2 flex items-center justify-between gap-4 fixed top-0 left-0 right-0 z-50 pointer-events-none select-none">
      <div className="flex items-center gap-2 text-sm">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M13 2H3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
          <circle cx="12" cy="13" r="1" />
        </svg>
        <span>Du är offline — ändringar sparas lokalt och synkas när du är online igen</span>
      </div>
      {queueLength > 0 && (
        <span className="text-xs font-bold bg-white text-amber-600 px-2 py-1 rounded">
          {queueLength} väntande ändringar
        </span>
      )}
    </div>
  );
}
