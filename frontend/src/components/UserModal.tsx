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
      const parts = fullName.trim().split(/s+/);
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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      role="dialog"
      aria-modal="true"
      aria-label="User profile"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#17171e] border border-[#2a2a2e] rounded-2xl p-8 w-full max-w-md text-white shadow-2xl flex flex-col items-center gap-4"
      >
        {/* Header */}
        <header className="w-full flex items-center justify-end mb-6">
          <button
            onClick={onClose}
            className="w-11 h-11 flex items-center justify-center text-2xl font-normal hover:text-indigo-400 transition-colors"
            aria-label="Close profile"
          >
            ×
          </button>
        </header>

        {/* Avatar */}
        <div
          role="img"
          aria-label="Profile picture"
          className="w-[155.52px] h-[155.52px] rounded-full border-4 border-[#2a2a2e] bg-[#6B0043] flex items-center justify-center text-white text-xl font-normal mb-6 shadow-lg"
        >
          {initials}
        </div>

        {/* Name */}
        <h1 className="text-2xl font-bold tracking-tight">{fullName || username}</h1>

        {/* Username */}
        {username && fullName && (
          <p className="text-slate-400 text-sm font-mono">@{username}</p>
        )}

        {/* Email */}
        <p className="text-slate-400 text-sm">{email}</p>

        <div className="mt-8 flex flex-col gap-2 w-full">
          <button
            onClick={() => setChangePasswordOpen(true)}
            className="w-full h-[52px] px-4 rounded-xl bg-[#17171e] border border-[#2a2a2e] text-white text-base font-medium hover:bg-[#2a2a2e] transition-colors"
          >
            Change password
          </button>
          <button
            onClick={onLogout}
            className="w-full h-[52px] px-4 rounded-xl bg-[#6B0043] text-white text-base font-medium hover:bg-[#8B0063] transition-colors"
          >
            Log out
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