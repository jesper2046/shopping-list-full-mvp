import type { AdminRecentEvent, Pagination } from '../../types';

interface AdminRecentProps {
  recent: AdminRecentEvent[];
  pagination: Pagination | null;
  loading: boolean;
  onPageChange: (page: number) => void;
}

function getTypeLabel(type: string): string {
  switch (type) {
    case 'user': return 'New user';
    case 'list': return 'New list';
    case 'item': return 'New item';
    default: return type;
  }
}

function getTypeColor(type: string): string {
  switch (type) {
    case 'user': return 'text-indigo-400';
    case 'list': return 'text-green-400';
    case 'item': return 'text-yellow-400';
    default: return 'text-slate-400';
  }
}

export function AdminRecent({ recent, pagination, loading, onPageChange }: AdminRecentProps) {
  if (loading) {
    return <div className="text-center py-8 text-slate-400">Loading events...</div>;
  }

  if (recent.length === 0) {
    return <div className="text-center py-8 text-slate-400 text-sm">No events</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-white mb-3">Recent events</h2>
      <div className="space-y-2">
        {recent.map((e) => (
          <div key={`${e.id}-${e.type}`} className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-3 flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-sm font-bold ${getTypeColor(e.type)}`}>
                  {getTypeLabel(e.type)}
                </span>
                <span className="text-xs text-slate-400">· by {e.owner_name}</span>
              </div>
              <div className="text-sm font-medium text-white truncate">{e.name}</div>
            </div>
            <div className="text-xs text-slate-400 shrink-0">
              {new Date(e.created_at).toLocaleString('en-US')}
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
            ← Previous
          </button>
          <span className="text-sm text-slate-400">
            Page {pagination.page} of {pagination.totalPages}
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
            Next →
          </button>
        </div>
      )}
    </div>
  );
}