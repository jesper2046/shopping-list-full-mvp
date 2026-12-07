import { useState, useEffect } from 'react';
import { getListMembers, inviteListMember, removeListMember } from '../api/lists';
import type { Member } from '../types';

interface ShareModalProps {
  listId: number;
  listName: string;
  isOwner: boolean;
  onClose: () => void;
}

export function ShareModal({ listId, listName, isOwner, onClose }: ShareModalProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [inviteUsername, setInviteUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadMembers();
  }, [listId]);

  const loadMembers = async () => {
    try {
      const data = await getListMembers(listId);
      setMembers(data.members || []);
      setError('');
    } catch (e: any) {
      setError(e.message || 'Kunde inte ladda medlemmar');
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteUsername.trim()) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await inviteListMember(listId, inviteUsername.trim());
      setSuccess('Inbjudan skickad');
      setInviteUsername('');
      await loadMembers();
    } catch (e: any) {
      setError(e.message || 'Inbjudan misslyckades');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (userId: number) => {
    if (!window.confirm('Ta bort medlem från listan?')) return;
    setLoading(true);
    try {
      await removeListMember(listId, userId);
      await loadMembers();
      setSuccess('Medlem borttagen');
    } catch (e: any) {
      setError(e.message || 'Kunde inte ta bort medlem');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-5 w-full max-w-md shadow-2xl text-white"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Dela “{listName}”</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
            aria-label="Stäng"
          >
            ×
          </button>
        </div>

        {/* Medlemmar */}
        <div className="mb-5">
          <h3 className="text-sm font-medium text-slate-300 mb-3">Medlemmar</h3>
          {members.length === 0 ? (
            <p className="text-xs text-slate-500">Inga andra medlemmar</p>
          ) : (
            <ul className="space-y-2">
              {members.map((m) => (
                <li key={m.id} className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#2a2a2e]">
                  <span className="text-sm">{m.username}</span>
                  {isOwner ? (
                    <button
                      onClick={() => handleRemove(m.id)}
                      className="text-xs text-red-400 hover:text-red-300"
                      aria-label={`Ta bort ${m.username}`}
                    >
                      ×
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Bjud in (endast ägare) */}
        {isOwner && (
          <form onSubmit={handleInvite} className="space-y-3">
            <label className="text-xs font-medium text-slate-300 block">Användarnamn</label>
            <input
              value={inviteUsername}
              onChange={(e) => setInviteUsername(e.target.value)}
              placeholder="t.ex. anna"
              className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2e] text-white text-sm focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={loading || !inviteUsername.trim()}
              className="w-full px-3 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Bjuder in...' : 'Bjud in'}
            </button>
          </form>
        )}

        {!isOwner && (
          <p className="text-xs text-slate-500 mt-2">Du är inte ägare till den här listan och kan inte bjuda in medlemmar.</p>
        )}

        {error && (
          <div className="mt-3 p-2 rounded-lg bg-red-600/20 border border-red-600/50 text-red-400 text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-3 p-2 rounded-lg bg-indigo-600/20 border border-indigo-600/50 text-indigo-400 text-sm">
            {success}
          </div>
        )}
      </div>
    </div>
  );
}
