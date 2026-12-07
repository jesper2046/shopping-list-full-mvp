import { useState, useEffect } from 'react';
import { onUpdateReady } from '../pwa';

interface UpdatePromptProps {
  onUpdate: () => void;
  onDismiss: () => void;
}

export function UpdatePrompt({ onUpdate, onDismiss }: UpdatePromptProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let mounted = true;

    onUpdateReady((registration) => {
      if (!mounted) return;
      if (registration.waiting) {
        setVisible(true);
      }
    });

    // Also check if there's already a waiting SW
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (mounted && reg?.waiting) {
        setVisible(true);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  const handleUpdate = async () => {
    await onUpdate();
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:max-w-md md:mx-auto md:left-auto md:right-auto z-50">
      <div className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-4 shadow-lg animate-slide-up">
        <div className="flex items-start gap-3">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="text-indigo-400 flex-shrink-0 mt-0.5"
            aria-hidden="true"
          >
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            <polyline points="17 9 22 4 17 4" />
            <line x1="21" y1="9" x2="9" y2="9" />
            <polyline points="11 17 6 12 11 7" />
          </svg>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-white">En ny version finns</h3>
            <p className="text-sm text-slate-400 mt-1">
              Uppdatera för att få de senaste förbättringarna och felkorrigeringarna.
            </p>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <button
            onClick={handleUpdate}
            className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white font-medium py-2.5 px-4 rounded-lg transition-colors min-h-[44px]"
          >
            Uppdatera
          </button>
          <button
            onClick={onDismiss}
            className="flex-1 bg-transparent border border-[#2a2a2e] hover:bg-[#2a2a2e] text-slate-300 font-medium py-2.5 px-4 rounded-lg transition-colors min-h-[44px]"
          >
            Inte nu
          </button>
        </div>
      </div>
    </div>
  );
}