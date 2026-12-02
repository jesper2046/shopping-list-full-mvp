import { useState, KeyboardEvent, useEffect, useRef } from 'react';
import { useLists } from '../hooks/useLists';
import { useAuth } from '../hooks/AuthContext';
import { AddItemFooter } from './AddItemFooter';
import { ConfirmModal } from './ConfirmModal';
import type { List, User } from '../types';
import { ShareModal } from './ShareModal';

interface ListsViewProps {
  token: string | null;
  onSelectList: (list: List) => void;
  user: User | null;
  onLogout: () => void;
  onSearch: () => void;
}

function getInitials(fullName?: string, username?: string): string {
  if (fullName) {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }
  return username?.[0]?.toUpperCase() || '?';
}

export function ListsView({ token, onSelectList, user, onLogout, onSearch }: ListsViewProps) {
  const { lists, loading, createList, deleteList } = useLists();
  const { logout } = useAuth();
  const [newListName, setNewListName] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; listId: number | null }>({ isOpen: false, listId: null });
  const [shareList, setShareList] = useState<List | null>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCreateList = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      createList(newListName);
      setNewListName('');
    }
  };

  const handleDeleteList = (e: React.MouseEvent, listId: number) => {
    e.stopPropagation();
    setDeleteModal({ isOpen: true, listId });
  };

  const confirmDeleteList = () => {
    if (deleteModal.listId) {
      deleteList(deleteModal.listId);
    }
    setDeleteModal({ isOpen: false, listId: null });
  };

  const handleLogout = () => {
    logout();
    onLogout();
    setShowUserMenu(false);
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center pt-0 pb-[calc(20px+env(safe-area-inset-bottom))] px-4 bg-[#0a0a0a] text-white font-sans antialiased md:max-w-[700px] md:mx-auto md:px-6 md:pb-0">
      {/* Header */}
      <header className="w-full self-stretch px-4 py-4 border-b border-[#2a2a2e]">
        <div className="flex items-center justify-between w-full self-stretch">
          <div className="flex items-center gap-3">
            {/* User avatar - larger, round, purple with initials */}
            <div className="relative">
              <button
                className="p-1 rounded-full hover:bg-[#17171e] transition-colors"
                onClick={(e) => { e.stopPropagation(); setShowUserMenu(!showUserMenu); }}
                aria-label="Användarmeny"
              >
                <div className="w-[28px] h-[28px] rounded-full bg-[#6B0043] flex items-center justify-center text-white font-normal text-[14px]">
                  {getInitials(user?.full_name, user?.username)}
                </div>
              </button>

              {showUserMenu && (
                <div
                  ref={userMenuRef}
                  className="absolute left-0 mt-2 w-48 bg-[#17171e] border border-[#2a2a2e] rounded-xl shadow-lg overflow-hidden z-50"
                >
                  <div className="px-4 py-3 border-b border-[#2a2a2e]">
                    <p className="font-semibold text-white text-sm">{user?.username}</p>
                    <p className="text-xs text-slate-300 flex items-center gap-1">
                      <span className="font-medium">Email:</span>
                      <span>{user?.email}</span>
                    </p>
                  </div>
                  <button className="w-full px-4 py-2 text-left text-red-400 font-medium text-sm hover:bg-red-600/20 hover:text-red-300 transition-colors rounded-lg border border-red-600/50 hover:border-red-400 text-center flex items-center justify-center gap-2" onClick={handleLogout}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Logga ut
          </button>
                </div>
              )}
            </div>
            {/* Full name next to avatar */}
            {user?.full_name && (
              <span className="font-bold text-white text-sm ml-2">{user.full_name}</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {/* Sök - förstoringsglas enligt mockup */}
            <button
              onClick={onSearch}
              className="p-1 rounded-lg hover:bg-[#2a2a2e] transition-colors text-slate-400 hover:text-white"
              aria-label="Sök"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 w-full py-6 px-4">
        {/* Lists */}
        {loading ? (
          <div className="text-center py-8 text-slate-400">Laddar listor...</div>
        ) : lists.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-sm">
            Inga listor ännu. Skapa din första lista nedan!
          </div>
        ) : (
          <ul className="space-y-2">
            {lists.map((list) => (
              <li
                key={list.id}
                className="flex items-center justify-between p-4 px-5 border-b border-[#2a2a2e] text-sm min-h-[52px] hover:bg-[#17171e]/30 transition-colors cursor-pointer"
                onClick={() => onSelectList(list)}
              >
                <div className="flex items-center gap-3">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-indigo-400 flex-shrink-0">
                    <path d="M9 11l3 3L22 4" />
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                  </svg>
                  <span className="font-medium">{list.name}</span>
                  <button
                      onClick={(e) => { e.stopPropagation(); setShareList(list); }}
                      className="p-1 rounded-lg hover:bg-[#2a2a2e] transition-colors text-slate-400 hover:text-indigo-400"
                      aria-label="Dela lista"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </svg>
                    </button>
                  </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 text-xs">{list.item_count ?? 0} {list.item_count === 1 ? 'vara' : 'varor'}</span>
                  <button
                    onClick={(e) => handleDeleteList(e, list.id)}
                    className="p-2 rounded-lg hover:bg-[#2a2a2e] transition-colors text-slate-400 hover:text-red-400"
                    aria-label="Ta bort lista"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

      <AddItemFooter
        placeholder="Ny lista"
        value={newListName}
        onChange={(e) => setNewListName(e.target.value)}
        onSubmit={(e) => { e.preventDefault(); createList(newListName); setNewListName(''); }}
        onKeyPress={(e) => { if (e.key === 'Enter') { createList(newListName); setNewListName(''); } }}
      />

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, listId: null })}
        onConfirm={confirmDeleteList}
        title="Ta bort lista"
        message="Är du säker på att du vill ta bort den här listan? Alla varor i listan kommer också att tas bort."
        confirmText="Ta bort"
        cancelText="Avbryt"
        variant="danger"
      />
      {shareList && (
        <ShareModal
          listId={shareList.id}
          listName={shareList.name}
          isOwner={Boolean(shareList.is_owner)}
          onClose={() => setShareList(null)}
        />
      )}
    </div>
  );
}
