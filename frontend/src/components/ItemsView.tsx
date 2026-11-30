import { useState, useEffect, KeyboardEvent } from 'react';
import { useItems } from '../hooks/useItems';
import { useAuth } from '../hooks/useAuth';
import { useDarkMode } from '../hooks/useDarkMode';
import type { Item } from '../types';

interface ItemsViewProps {
  token: string | null;
  list: { id: number; name: string } | null;
  onBack: () => void;
  user: { username: string; email: string } | null;
  darkMode: boolean;
  onToggleDark: () => void;
  onLogout: () => void;
}

function sortItems(arr: Item[]): Item[] {
  return [...arr].sort((a, b) => (b.starred || 0) - (a.starred || 0));
}

export function ItemsView({ token, list, onBack, user, darkMode, onToggleDark, onLogout }: ItemsViewProps) {
  const { items, loading, loadItems, addItem, toggleItem, toggleStarred, deleteItem } = useItems(token);
  const { toggleDarkMode } = useDarkMode();
  const { logout } = useAuth();
  const [newItemName, setNewItemName] = useState('');
  const [showCompleted, setShowCompleted] = useState(true);
  const [showUserMenu, setShowUserMenu] = useState(false);

  useEffect(() => {
    if (list?.id) {
      loadItems(list.id);
    }
  }, [list?.id, loadItems]);

  const handleAddItem = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      addItem(list!.id, newItemName);
      setNewItemName('');
    }
  };

  const handleDeleteItem = (e: React.MouseEvent, itemId: number) => {
    e.stopPropagation();
    if (confirm('Ta bort vara?')) {
      deleteItem(list!.id, itemId);
    }
  };

  const handleLogout = () => {
    logout();
    onLogout();
    setShowUserMenu(false);
  };

  const openItems = items.filter((i) => i.completed !== 1);
  const completedItems = items.filter((i) => i.completed === 1);

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center pt-0 pb-[calc(20px+env(safe-area-inset-bottom))] px-4 bg-[#0a0a0a] text-white font-sans antialiased md:max-w-[700px] md:mx-auto md:px-6 md:pb-0">
      {/* Header */}
      <header className="w-full self-stretch px-4 py-4 border-b border-[#2a2a2e]">
        <div className="flex items-center justify-between w-full self-stretch">
          <button
            className="flex items-start gap-2 text-indigo-500 font-bold text-lg p-4 min-h-[48px] hover:bg-[#17171e] transition-colors"
            onClick={onBack}
            aria-label="Tillbaka till listor"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
          </button>
          <div className="flex-1 text-left">
            <h1 className="mb-0 mt-0 text-3xl font-bold text-indigo-400 tracking-tight leading-none">
              {list?.name}
            </h1>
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
                    <p className="text-xs text-slate-300 flex items-center gap-1">
                      <span className="font-medium">Email:</span>
                      <span>{user?.email}</span>
                    </p>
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
      <main className="flex-1 overflow-y-auto overflow-touch w-full px-4 pb-20">
        {/* Add item form */}
        <form className="mb-4" onSubmit={(e) => { e.preventDefault(); addItem(list!.id, newItemName); setNewItemName(''); }}>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Lägg till en vara..."
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onKeyDown={handleAddItem}
              className="flex-1 p-3 px-4 text-sm border border-[#3a3a3e] rounded-xl outline-none bg-[#17171e] text-white min-h-[44px] focus:border-indigo-500 transition-colors duration-150"
            />
            <button
              type="submit"
              disabled={!newItemName.trim()}
              className="bg-indigo-600 text-white font-semibold border-none rounded-xl cursor-pointer min-h-[44px] px-4 text-sm hover:bg-indigo-700 transition-all duration-150 shadow-md shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Lägg till
            </button>
          </div>
        </form>

        {/* Open items */}
        <div className="space-y-2">
          {sortItems(openItems).map((item) => (
            <div key={item.id} className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <input
                  type="checkbox"
                  checked={item.completed === 1}
                  onChange={() => toggleItem(list!.id, item.id, item.completed === 1 ? 0 : 1)}
                  className="w-6 h-6 cursor-pointer shrink-0 rounded-full appearance-none border-2 border-[#5a5a5e] bg-[#17171e] focus:border-indigo-500 transition-all duration-150"
                />
                <span className="truncate block text-white">{item.name}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => toggleStarred(list!.id, item.id, item.starred === 1 ? 0 : 1)}
                  className="bg-transparent border-none cursor-pointer p-1 min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-indigo-400 transition-colors"
                  aria-label={item.starred === 1 ? 'Ta bort favorit' : 'Markera som favorit'}
                >
                  {item.starred === 1 ? '★' : '☆'}
                </button>
                <button
                  onClick={(e) => handleDeleteItem(e, item.id)}
                  className="bg-transparent border-none cursor-pointer p-1 min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-red-400 transition-colors"
                  aria-label="Ta bort vara"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </button>
              </div>
            </div>
          ))}

          {openItems.length === 0 && !loading && (
            <div className="text-center py-8 text-slate-400 text-sm">
              Inga varor i listan ännu. Lägg till din första vara ovan!
            </div>
          )}
        </div>

        {/* Completed items section */}
        {completedItems.length > 0 && (
          <div className="mt-6">
            <button
              className="flex items-center gap-2 w-full text-left px-4 py-3 text-slate-400 hover:text-white transition-colors"
              onClick={() => setShowCompleted(!showCompleted)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className={`transition-transform ${showCompleted ? 'rotate-90' : ''}`}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
              <span className="font-medium text-lg">Slutförda ({completedItems.length})</span>
            </button>

            {showCompleted && (
              <div className="space-y-2 mt-2">
                {sortItems(completedItems).map((item) => (
                  <div key={item.id} className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-4 flex items-center justify-between gap-3 opacity-60">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked
                        onChange={() => toggleItem(list!.id, item.id, 0)}
                        className="w-6 h-6 cursor-pointer shrink-0 rounded-full appearance-none border-2 border-indigo-600 bg-indigo-600 focus:border-indigo-500 transition-all duration-150"
                      />
                      <span className="truncate block text-slate-300 line-through">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => toggleStarred(list!.id, item.id, item.starred === 1 ? 0 : 1)}
                        className="bg-transparent border-none cursor-pointer p-1 min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-indigo-400 transition-colors"
                      >
                        {item.starred === 1 ? '★' : '☆'}
                      </button>
                      <button
                        onClick={(e) => handleDeleteItem(e, item.id)}
                        className="bg-transparent border-none cursor-pointer p-1 min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-red-400 transition-colors"
                      >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className="text-center py-8 text-slate-400">Laddar varor...</div>
        )}
      </main>

      {/* Fixed footer - Add item form at bottom */}
      <div className="fixed inset-x-0 bottom-0 w-full border-t border-[#2a2a2e] bg-[#0a0a0a] pb-[calc(20px+env(safe-area-inset-bottom))] pt-4 px-4 md:relative md:mx-auto md:mt-4 md:rounded-2xl md:shadow-xl md:border md:border-[#2a2a2e] md:pb-4 md:inset-x-auto md:static md:w-full md:max-w-[700px]">
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); addItem(list!.id, newItemName); setNewItemName(''); }}>
          <button type="submit" className="text-indigo-400 font-bold text-xl shrink-0">+</button>
          <input value={newItemName} onChange={(e) => setNewItemName(e.target.value)} onKeyPress={(e) => { if (e.key === 'Enter') addItem(list!.id, newItemName); setNewItemName(''); }} placeholder="Lägg till en vara..." className="flex-1 bg-transparent text-white text-base outline-none" />
        </form>
      </div>
    </div>
  );
}

function handleAddItem(e: KeyboardEvent<HTMLInputElement>) {
  if (e.key === 'Enter') {
    // Handled by form onSubmit
  }
}

function handleDeleteItem(e: React.MouseEvent, itemId: number) {
  e.stopPropagation();
  if (confirm('Ta bort vara?')) {
    // deleteItem is called from parent via useItems hook
  }
}