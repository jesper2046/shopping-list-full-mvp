import { useState, useEffect } from 'react';
import { useItems } from '../hooks/useItems';
import { useAuth } from '../hooks/AuthContext';
import { AddItemFooter } from './AddItemFooter';
import type { Item } from '../types';

interface ItemsViewProps {
  token: string | null;
  list: { id: number; name: string } | null;
  onBack: () => void;
  user: { username: string; email: string } | null;
  onLogout: () => void;
}

function sortItems(arr: Item[]): Item[] {
  return [...arr].sort((a, b) => (b.starred || 0) - (a.starred || 0));
}

export function ItemsView({ token, list, onBack, user, onLogout }: ItemsViewProps) {
  const { items, loading, loadItems, addItem, toggleItem, toggleStarred, deleteItem } = useItems();
  const { logout } = useAuth();
  const [newItemName, setNewItemName] = useState('');
  const [showCompleted, setShowCompleted] = useState(true);
  const [showUserMenu, setShowUserMenu] = useState(false);

  useEffect(() => {
    if (list?.id) {
      loadItems(list.id);
    }
  }, [list?.id, loadItems]);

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
                  <button className="w-full px-4 py-2 text-left text-red-400 font-medium text-sm hover:bg-[#17171e] transition-colors rounded-lg border border-[#2a2a2e] hover:border-red-400 text-center" onClick={handleLogout}>Logga ut</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto overflow-touch w-full px-4 pb-20">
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

      <AddItemFooter
              placeholder="Lägg till en vara..."
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onSubmit={(e) => { e.preventDefault(); addItem(list!.id, newItemName); setNewItemName(''); }}
              onKeyPress={(e) => { if (e.key === 'Enter') { addItem(list!.id, newItemName); setNewItemName(''); } }}
            />
    </div>
  );
}
