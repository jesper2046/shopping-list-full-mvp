import type { AdminUser, Pagination } from '../../types';

interface AdminUsersProps {
  users: AdminUser[];
  pagination: Pagination | null;
  loading: boolean;
  onPageChange: (page: number) => void;
}

export function AdminUsers({ users, pagination, loading, onPageChange }: AdminUsersProps) {
  if (loading) {
    return <div className="text-center py-8 text-slate-400">Laddar användare...</div>;
  }

  if (users.length === 0) {
    return <div className="text-center py-8 text-slate-400 text-sm">Inga användare hittades</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Alla användare</h2>
        <button className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
          Uppdatera
        </button>
      </div>

      <div className="space-y-3">
        {users.map((u) => (
          <div key={u.id} className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-4 flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-white">{u.username}</div>
              <div className="text-xs text-slate-400">{u.email}</div>
              {u.full_name && <div className="text-xs text-slate-400">{u.full_name}</div>}
            </div>
            <div className="text-right shrink-0">
              <div className="text-xs text-slate-400">
                {u.last_login
                  ? new Date(u.last_login).toLocaleString('sv-SE')
                  : 'Aldrig inloggad'}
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