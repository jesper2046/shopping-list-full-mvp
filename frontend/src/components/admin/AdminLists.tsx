import type { AdminList, Pagination } from '../../types';

interface AdminListsProps {
  lists: AdminList[];
  pagination: Pagination | null;
  loading: boolean;
  onPageChange: (page: number) => void;
}

export function AdminLists({ lists, pagination, loading, onPageChange }: AdminListsProps) {
  if (loading) {
    return <div className="text-center py-8 text-slate-400">Loading lists...</div>;
  }

  if (lists.length === 0) {
    return <div className="text-center py-8 text-slate-400 text-sm">No lists found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">All lists</h2>
        <button className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
          Refresh
        </button>
      </div>

      <div className="space-y-3">
        {lists.map((l) => (
          <div key={l.id} className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-4 flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-white">{l.name}</div>
              <div className="text-xs text-slate-400">Owner: {l.owner_name}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-sm font-bold text-white">
                {l.item_count} item{l.item_count !== 1 ? 's' : ''}
              </div>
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