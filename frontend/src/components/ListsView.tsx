import { useState, KeyboardEvent } from 'react';
import { useLists } from '../hooks/useLists';
import { useAuth } from '../hooks/useAuth';
import { useDarkMode } from '../hooks/useDarkMode';
import type { List } from '../types';

interface ListsViewProps {
  token: string | null;
  onSelectList: (list: List) => void;
  user: { username: string; email: string } | null;
  darkMode: boolean;
  onToggleDark: () => void;
  onLogout: () => void;
}

export function ListsView({ token, onSelectList, user, darkMode, onToggleDark, onLogout }: ListsViewProps) {
  const { lists, loading, createList, deleteList } = useLists(token);
  const { toggleDarkMode } = useDarkMode();
  const { logout } = useAuth();
  const [newListName, setNewListName] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleCreateList = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      createList(newListName);
      setNewListName('');
    }
  };

  const handleDeleteList = (e: React.MouseEvent, listId: number) => {
    e.stopPropagation();
    if (confirm('Ta bort lista?')) {
      deleteList(listId);
    }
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
          <div className="flex items-center gap-2">
            <div className="border-2 border-indigo-600 text-white rounded-full flex items-center justify-center w-10 h-10 text-sm font-bold" onClick={(e) => { e.stopPropagation(); window.location.reload(); }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-indigo-400">The List</h1>
          </div>
          <div className="flex items-center gap-3">
            {/* Dark mode toggle */}
            <label className="flex items-center gap-2 cursor-pointer select-none" onClick={() => toggleDarkMode()}>
              <span className="text-xs font-medium text-slate-400">Mörkt läge</span>
              <div className="relative w-6 h-6 shrink-0">
                <input
                  type="checkbox"
                  checked={darkMode}
                  onChange={(e) => { e.stopPropagation(); toggleDarkMode(); }}
                  className="w-6 h-6 shrink-0 rounded appearance-none border-2 transition-all duration-150 bg-indigo-600 border-indigo-600"
                />
                {darkMode && (
                  <span className="absolute text-white text-xs font-bold top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">✓</span>
                )}
              </div>
            </label>

            {/* User menu */}
            <div className="relative">
              <button
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-[#17171e] transition-colors"
                onClick={(e) => { e.stopPropagation(); setShowUserMenu(!showUserMenu); }}
                aria-label="Användarmeny"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                  {user?.username?.[0].toUpperCase() || '?'}
                </div>
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-[#17171e] border border-[#2a2a2e] rounded-xl shadow-lg overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-[#2a2a2e]">
                    <p className="font-semibold text-white text-sm">{user?.username}</p>
                    <p className="text-xs text-slate-400">{user?.email}</p>
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer select-none px-4 py-3" onClick={() => toggleDarkMode()}>
                    <span className="text-xs font-medium text-slate-400">Mörkt läge</span>
                    <div className="relative w-6 h-6 shrink-0">
                      <input
                        type="checkbox"
                        checked={darkMode}
                        onChange={(e) => { e.stopPropagation(); toggleDarkMode(); }}
                        className="w-6 h-6 shrink-0 rounded appearance-none border-2 transition-all duration-150 bg-indigo-600 border-indigo-600"
                      />
                      {darkMode && (
                        <span className="absolute text-white text-xs font-bold top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">✓</span>
                      )}
                    </div>
                  </label>
                  <button className="w-full px-4 py-2 text-left text-red-400 font-medium text-sm hover:bg-[#17171e] transition-colors rounded-lg border border-[#2a2a2e] hover:border-red-400 text-center" onClick={handleLogout}>Logga ut</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 w-full py-6 px-4">
        {/* Create list form */}
        <form className="mb-6" onSubmit={(e) => { e.preventDefault(); createList(newListName); setNewListName(''); }}>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Ny lista"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              onKeyDown={handleCreateList}
              className="flex-1 p-3 px-4 text-sm border border-[#3a3a3e] rounded-xl outline-none bg-[#17171e] text-white min-h-[44px] focus:border-indigo-500 transition-colors duration-150"
            />
            <button
              type="submit"
              disabled={!newListName.trim()}
              className="bg-indigo-600 text-white font-semibold border-none rounded-xl cursor-pointer min-h-[44px] px-4 text-sm hover:bg-indigo-700 transition-all duration-150 shadow-md shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Lägg till
            </button>
          </div>
        </form>

        {/* Lists */}
        {loading ? (
          <div className="text-center py-8 text-slate-400">Laddar listor...</div>
        ) : lists.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-sm">
            Inga listor ännu. Skapa din första lista ovan!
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
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 text-xs">{list.item_count ?? 0} vara{list.item_count !== 1 ? 'r' : ''}</span>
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
    </div>
  );
}

function handleCreateList(e: KeyboardEvent<HTMLInputElement>) {
  // Handled by form onSubmit
}

function handleDeleteList(e: React.MouseEvent, listId: number) {
  e.stopPropagation();
  if (confirm('Ta bort lista?')) {
    // deleteList is called from parent via useLists hook
  }
}