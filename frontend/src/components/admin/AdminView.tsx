import { useState, useEffect, useRef } from 'react';
import { useAdmin } from '../../hooks/useAdmin';
import { useAuth } from '../../hooks/AuthContext';
import { AdminTabs } from './AdminTabs';
import { AdminRecent } from './AdminRecent';
import { AdminUsers } from './AdminUsers';
import { AdminLists } from './AdminLists';
import { AdminItems } from './AdminItems';
import type { AdminTab } from '../../types';

interface AdminViewProps {
  token: string | null;
  user: { username: string; email: string } | null;
  onLogout: () => void;
}

export function AdminView({ token, user, onLogout }: AdminViewProps) {
  const {
    stats,
    loadStats,
    recent,
    recentPagination,
    loadRecent,
    users,
    usersPagination,
    loadUsers,
    lists,
    listsPagination,
    loadLists,
    items,
    itemsPagination,
    loadItems,
    isLoading,
  } = useAdmin(token);
  const { logout } = useAuth();
  
  const [activeTab, setActiveTab] = useState<AdminTab>('stats');
  const [loadedTabs, setLoadedTabs] = useState<Set<AdminTab>>(new Set());
  const [loadingTabs, setLoadingTabs] = useState<Set<AdminTab>>(new Set());
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Ref för att spåra tidigare loading-tillstånd per nyckel utan att trigga re-renders
  const prevLoadingRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    if (!loadedTabs.has(activeTab) && !loadingTabs.has(activeTab)) {
      setLoadingTabs(prev => new Set(prev).add(activeTab));
      setLoadedTabs(prev => new Set(prev).add(activeTab));
      if (activeTab === 'stats') {
        loadStats();
        loadRecent(1);
      } else if (activeTab === 'users') {
        loadUsers(1);
      } else if (activeTab === 'lists') {
        loadLists(1);
      } else if (activeTab === 'items') {
        loadItems(1);
      }
    }
  }, [activeTab]);

  // Rensa loadingTabs när laddning är klar – använder ref för att undvika oändlig loop
  useEffect(() => {
    const loadingKeys = ['stats', 'recent', 'users', 'lists', 'items'] as const;
    let anyLoading = false;
    for (const key of loadingKeys) {
      const current = isLoading(key);
      const previous = prevLoadingRef.current[key];
      if (current) anyLoading = true;
      // Detektera övergång true -> false
      if (previous === true && current === false) {
        setLoadingTabs(prev => {
          const next = new Set(prev);
          next.delete(activeTab);
          return next;
        });
      }
      prevLoadingRef.current[key] = current;
    }
    // Om inget laddar längre, rensa allt
    if (!anyLoading && loadingTabs.size > 0) {
      setLoadingTabs(new Set());
    }
  }, [isLoading, activeTab, loadingTabs]);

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
            <h1 className="text-xl font-bold text-indigo-400">Admin – dashboard</h1>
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
                  {user?.username?.[0].toUpperCase() || 'A'}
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
      <main className="flex-1 w-full py-6 px-4">
        {/* Stats cards (always visible on stats tab) */}
        {activeTab === 'stats' && stats && (
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-4 text-center">
              <div className="text-3xl font-bold text-indigo-400">{stats.user_count}</div>
              <div className="text-xs text-slate-400">Användare</div>
            </div>
            <div className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-4 text-center">
              <div className="text-3xl font-bold text-green-400">{stats.list_count}</div>
              <div className="text-xs text-slate-400">Listor</div>
            </div>
            <div className="bg-[#17171e] border border-[#2a2a2e] rounded-xl p-4 text-center">
              <div className="text-3xl font-bold text-yellow-400">{stats.item_count}</div>
              <div className="text-xs text-slate-400">Varor</div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <AdminTabs activeTab={activeTab} onTabChange={setActiveTab} />

        {/* Tab content */}
        {activeTab === 'stats' && (
          <AdminRecent
            recent={recent}
            pagination={recentPagination}
            loading={isLoading('recent')}
            onPageChange={loadRecent}
          />
        )}

        {activeTab === 'users' && (
          <AdminUsers
            users={users}
            pagination={usersPagination}
            loading={isLoading('users')}
            onPageChange={loadUsers}
          />
        )}

        {activeTab === 'lists' && (
          <AdminLists
            lists={lists}
            pagination={listsPagination}
            loading={isLoading('lists')}
            onPageChange={loadLists}
          />
        )}

        {activeTab === 'items' && (
          <AdminItems
            items={items}
            pagination={itemsPagination}
            loading={isLoading('items')}
            onPageChange={loadItems}
          />
        )}
      </main>
    </div>
  );
}
