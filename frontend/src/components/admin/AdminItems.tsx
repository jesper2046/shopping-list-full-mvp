import type { AdminItem, Pagination } from '../../types';

interface AdminItemsProps {
  items: AdminItem[];
  pagination: Pagination | null;
  loading: boolean;
  onPageChange: (page: number) => void;
}

export function AdminItems({ items, pagination, loading, onPageChange }: AdminItemsProps) {
  if (loading) {
    return <div className="text-center py-8 text-slate-400">Laddar varor...</div>;
  }

  if (items.length === 0) {
    return <div className="text-center py-8 text-slate-400 text-sm">Inga varor hittades</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Alla varor</h2>
        <button className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
          Uppdatera
        </button>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-4 flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-white">{item.name}</div>
              <div className="text-xs text-slate-400">
                Lista: {item.list_name} · Ägare: {item.owner_name}
              </div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <span className={`text-xs font-medium ${
                item.completed === 1 ? 'text-green-400' : 'text-slate-400'
              }`}>
                {item.completed === 1 ? 'Klar' : 'Öppen'}
              </span>
              <span className={`text-xs font-medium ${
                item.starred === 1 ? 'text-yellow-400' : 'text-slate-400'
              }`}>
                {item.starred === 1 ? '★ Favorit' : ''}
              </span>
            </div>
          </div>
        ))}
      </div>

      {pagination && (
        <div className="mt-6 flex items-center justify-between gap-4">
          <button
            onClick={() => onPageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              pagination.page <= 1
                ? 'text-slate-500 bg-transparent cursor-not-allowed'
                : 'text-indigo-400 hover:bg-indigo-500/10'
            }`}
          >
            ← Föregående
          </button>
          <span className="text-sm text-slate-400">
            Sida {pagination.page} av {pagination.totalPages}
          </span>
          <button
            onClick={() => onPageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.totalPages}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              pagination.page >= pagination.totalPages
                ? 'text-slate-500 bg-transparent cursor-not-allowed'
                : 'text-indigo-400 hover:bg-indigo-500/10'
            }`}
          >
            Nästa →
          </button>
        </div>
      )}
    </div>
  );
}