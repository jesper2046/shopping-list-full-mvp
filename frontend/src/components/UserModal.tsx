import { useState } from 'react';
import { ChangePasswordModal } from './ChangePasswordModal';

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  username: string | null;
  email: string | null;
  fullName?: string | null;
}

export function UserModal({ isOpen, onClose, onLogout, username, email, fullName }: UserModalProps) {
  const initials = (() => {
    if (fullName) {
      const parts = fullName.trim().split(/\s+/);
      if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      return parts[0][0].toUpperCase();
    }
    return username?.[0]?.toUpperCase() || '?';
  })();
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      aria-hidden="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#17171e] border border-[#2a2a2e] rounded-2xl p-8 w-full max-w-md text-white shadow-2xl flex flex-col items-center gap-4"
      >
        {/* Header */}
        <header className="w-full flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-400">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <h1 className="text-lg font-bold tracking-tight">Profil</h1>
          </div>
          <button
            onClick={onClose}
            className="text-lg font-medium hover:text-indigo-400 transition-colors"
            aria-label="Avbryt"
          >
            Avbryt
          </button>
        </header>

        {/* Avatar */}
        <div className="w-40 h-40 rounded-full border-4 border-[#2a2a2e] bg-[#6B0043] flex items-center justify-center text-white text-3xl font-bold mb-6 shadow-lg">
          {initials}
        </div>

        {/* Name */}
        <h1 className="text-2xl font-bold tracking-tight">{fullName || username}</h1>

        {/* Email */}
        <p className="text-slate-400 text-sm">{email}</p>

        <div className="mt-8 flex flex-col gap-2 w-full">
          <button
            onClick={() => setChangePasswordOpen(true)}
            className="w-full px-4 py-3.5 rounded-xl bg-[#17171e] border border-[#2a2a2e] text-white text-base font-medium hover:bg-[#2a2a2e] transition-colors"
          >
            Byt lösenord
          </button>
          <button
            onClick={onLogout}
            className="w-full px-4 py-4 rounded-xl bg-[#6B0043] text-white text-lg font-medium hover:bg-[#8B0063] transition-colors"
          >
            Logga ut
          </button>
        </div>

        {changePasswordOpen && (
          <ChangePasswordModal
            isOpen={changePasswordOpen}
            onClose={() => setChangePasswordOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
