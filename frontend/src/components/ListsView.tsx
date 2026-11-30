import { useState, KeyboardEvent } from 'react';
import { useLists } from '../hooks/useLists';
import type { List } from '../types';

interface ListsViewProps {
  token: string | null;
  onSelectList: (list: List) => void;
}

export function ListsView({ token, onSelectList }: ListsViewProps) {
  const { lists, loading, createList, deleteList } = useLists(token);
  const [newListName, setNewListName] = useState('');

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