import { useState, KeyboardEvent } from 'react';
import { searchItems } from '../api/lists';
import type { SearchResult } from '../types';

interface SearchViewProps {
  onClose: () => void;
  onSelectResult: (result: SearchResult) => void;
}

export function SearchView({ onClose, onSelectResult }: SearchViewProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
  };

  const handleSubmit = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') runSearch();
  };

  const runSearch = async () => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const data = await searchItems(query.trim());
      setResults(data.results || []);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (result: SearchResult) => {
    onSelectResult(result);
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center pt-[env(safe-area-inset-top)] pb-[calc(20px+env(safe-area-inset-bottom))] px-4 bg-[#0a0a0a] text-white font-sans antialiased md:max-w-[700px] md:mx-auto md:px-6 md:pb-0">
      {/* Header */}
      <header className="w-full self-stretch px-4 py-4 border-b border-[#2a2a2e] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-400">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <h1 className="text-lg font-bold tracking-tight">Search</h1>
        </div>
        <button
          onClick={onClose}
          className="text-lg font-medium hover:text-indigo-400 transition-colors"
          aria-label="Cancel"
        >
          Cancel
        </button>
      </header>

      {/* Search input */}
      <div className="w-full px-4 py-4 relative">
        <input
          autoFocus
          value={query}
          onChange={handleChange}
          onKeyDown={handleSubmit}
          placeholder="Search for item..."
          className="w-full px-4 py-3 rounded-xl bg-[#17171e] border border-[#2a2a2e] text-white text-base focus:outline-none focus:border-indigo-500 pr-10"
        />
        {query.trim() && (
          <button
            onClick={() => { setQuery(''); setResults([]); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
            aria-label="Clear search"
          >
            ×
          </button>
        )}
      </div>

      {/* Results or empty state */}
      <main className="flex-1 w-full overflow-y-auto px-4 pb-4 flex flex-col items-center">
        {loading ? (
          <div className="text-center py-20 text-slate-400">Searching...</div>
        ) : results.length === 0 && query.trim() ? (
          <div className="text-center py-20 flex flex-col items-center">
            <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-400 mb-6">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <p className="text-slate-400 text-base">No results for "{query}"</p>
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-20 flex flex-col items-center">
            <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-400 mb-6">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <p className="text-slate-300 text-base leading-relaxed px-4">
              What are you looking for? You can search items, steps, and notes
            </p>
          </div>
        ) : (
          <ul className="w-full space-y-2">
            {results.map((result) => (
              <li
                key={result.id}
                onClick={() => handleSelect(result)}
                className="flex items-center justify-between p-4 px-5 border-b border-[#2a2a2e] text-sm min-h-[52px] hover:bg-[#17171e]/30 transition-colors cursor-pointer"
              >
                <div className="flex-1 min-w-0">
                  <span className="block text-white truncate">{result.name}</span>
                  <span className="block text-slate-400 text-xs mt-0.5">List: {result.list_name}</span>
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-400 flex-shrink-0">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}