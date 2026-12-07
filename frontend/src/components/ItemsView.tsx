import { useState, useEffect } from 'react';
import { useItems } from '../hooks/useItems';
import { AddItemFooter } from './AddItemFooter';
import type { Item } from '../types';
import { ShareModal } from './ShareModal';

interface ItemsViewProps {
  list: { id: number; name: string; is_owner?: boolean } | null;
  onBack: () => void;
  onLogout: () => void;
}

function sortItems(arr: Item[]): Item[] {
  return [...arr].sort((a, b) => (b.starred || 0) - (a.starred || 0));
}

export function ItemsView({ list, onBack, onLogout }: ItemsViewProps) {
  const { items, loading, loadItems, addItem, toggleItem, toggleStarred, updateItem } = useItems();
  const [newItemName, setNewItemName] = useState('');
  const [showCompleted, setShowCompleted] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [editItemName, setEditItemName] = useState('');

  useEffect(() => {
    if (list?.id) {
      loadItems(list.id);
    }
  }, [list?.id, loadItems]);

  useEffect(() => {
    if (!list?.id) return;

    const refreshItems = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void loadItems(list.id, true);
      }
    };
    const intervalId = window.setInterval(refreshItems, 3000);
    document.addEventListener('visibilitychange', refreshItems);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', refreshItems);
    };
  }, [list?.id, loadItems]);

  const openItems = items.filter((i) => i.completed !== 1);
  const completedItems = items.filter((i) => i.completed === 1);

  const handleSaveItemName = async (itemId: number) => {
    if (!editItemName.trim()) {
      setEditingItemId(null);
      return;
    }
    try {
      await updateItem(list!.id, itemId, { name: editItemName.trim() });
      setEditingItemId(null);
    } catch (err) {
      console.error('Failed to update item name:', err);
      setEditingItemId(null);
    }
  };

  const renderItemRow = (item: Item, completed: 0 | 1) => {
    const isEditing = editingItemId === item.id;
    return (
      <div key={item.id} className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-4 flex items-center justify-between gap-3">
        <div className="relative flex items-center gap-3 flex-1 min-w-0">
          <input
            type="checkbox"
            checked={completed === 1}
            onChange={() => toggleItem(list!.id, item.id, completed === 1 ? 0 : 1)}
            className="w-6 h-6 cursor-pointer shrink-0 rounded-full appearance-none border-2 border-[#5a5a5e] bg-[#17171e] checked:bg-indigo-400 checked:border-indigo-400 focus:border-indigo-500 focus:checked:border-indigo-400 transition-all duration-150"
          />
          {completed === 1 && (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none text-black"
              aria-hidden="true"
            >
              <path d="M5 13l4 4L19 7" />
            </svg>
          )}
          {isEditing ? (
            <input
              autoFocus
              value={editItemName}
              onChange={(e) => setEditItemName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveItemName(item.id);
                } else if (e.key === 'Escape') {
                  setEditingItemId(null);
                }
              }}
              onBlur={() => handleSaveItemName(item.id)}
              className="w-full px-3 py-2 rounded-lg bg-[#17171e] border border-indigo-500 text-white text-sm focus:outline-none"
            />
          ) : (
            <>
              <span className="truncate block text-white">{item.name}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingItemId(item.id);
                  setEditItemName(item.name);
                }}
                className="p-1 rounded-lg hover:bg-[#2a2a2e] text-slate-400 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
                aria-label="Redigera vara"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </button>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => toggleStarred(list!.id, item.id, item.starred === 1 ? 0 : 1)}
            className="bg-transparent border-none cursor-pointer p-1 min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-indigo-400 transition-colors"
            aria-label={item.starred === 1 ? 'Ta bort favorit' : 'Markera som favorit'}
          >
            {item.starred === 1 ? '★' : '☆'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center pt-[env(safe-area-inset-top)] pb-[calc(20px+env(safe-area-inset-bottom))] px-4 bg-[#0a0a0a] text-white font-sans antialiased md:max-w-[700px] md:mx-auto md:px-6 md:pb-0">
      {/* Header */}
      <header className="w-full self-stretch px-4 py-4 border-b border-[#2a2a2e]">
              <div className="w-full flex flex-col gap-1">
                <div className="flex items-start gap-2">
                  <button
                    className="flex items-start gap-2 text-indigo-500 font-bold text-lg p-4 min-h-[48px] hover:bg-[#17171e] transition-colors"
                    onClick={onBack}
                    aria-label="Tillbaka till listor"
                  >
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="15 18 9 12 15 6" />
                      </svg>
                    <span className="text-slate-400 font-medium text-sm mt-2">Listor</span>
                  </button>
                </div>
                <div className="flex items-start gap-2">
                  <h1 className="mb-0 mt-0 text-3xl font-bold text-indigo-400 tracking-tight leading-none">
                    {list?.name}
                  </h1>
                  <button
                      onClick={(e) => { e.stopPropagation(); setShareOpen(true); }}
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
              </div>
            </header>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto overflow-touch w-full px-4 pb-20">
              {/* Open items */}
              <div className="space-y-2">
                {sortItems(openItems).map((item) => renderItemRow(item, 0))}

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
                        {sortItems(completedItems).map((item) => renderItemRow(item, 1))}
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
      {shareOpen && list && (
        <ShareModal
          listId={list.id}
          listName={list.name}
          isOwner={Boolean(list.is_owner)}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
