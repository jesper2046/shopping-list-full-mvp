import { useState } from 'react';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ isOpen, onClose }: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Alla fält måste fyllas i');
      return;
    }
    if (newPassword.length < 6) {
      setError('Nytt lösenord måste vara minst 6 tecken');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Nytt lösenord och bekräftelse matchar inte');
      return;
    }

    setLoading(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { changePassword } = await import('../api/auth');
      await changePassword(currentPassword, newPassword);
      setSuccess('Lösenordet är ändrat');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Lösenordsbyte misslyckades');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      aria-hidden="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#17171e] border border-[#2a2a2e] rounded-2xl p-6 w-full max-w-md text-white shadow-2xl flex flex-col items-center gap-4"
      >
        {/* Header */}
        <header className="w-full flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-400">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <h1 className="text-lg font-bold tracking-tight">Byt lösenord</h1>
          </div>
          <button
            onClick={onClose}
            className="text-lg font-medium hover:text-indigo-400 transition-colors"
            aria-label="Avbryt"
          >
            Avbryt
          </button>
        </header>

        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-300">Nuvarande lösenord</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Nuvarande lösenord"
              className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2e] text-white text-sm focus:outline-none focus:border-indigo-500"
              disabled={loading}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-300">Nytt lösenord</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nytt lösenord (minst 6 tecken)"
              className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2e] text-white text-sm focus:outline-none focus:border-indigo-500"
              disabled={loading}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-300">Bekräfta nytt lösenord</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Bekräfta nytt lösenord"
              className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2e] text-white text-sm focus:outline-none focus:border-indigo-500"
              disabled={loading}
            />
          </div>

          {error && (
            <div className="mt-2 p-2 rounded-lg bg-red-600/20 border border-red-600/50 text-red-400 text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="mt-2 p-2 rounded-lg bg-indigo-600/20 border border-indigo-600/50 text-indigo-400 text-sm">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !currentPassword || !newPassword || !confirmPassword}
            className="w-full mt-4 px-4 py-4 rounded-xl bg-[#6B0043] text-white text-lg font-medium hover:bg-[#8B0063] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Sparar…' : 'Spara lösenord'}
          </button>
        </form>
      </div>
    </div>
  );
}
