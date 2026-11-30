import { useState } from 'react';
import type { User } from '../types';

interface LayoutProps {
  user: User | null;
  darkMode: boolean;
  onToggleDark: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function Layout({ user, darkMode, onToggleDark, onLogout, children }: LayoutProps) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 bg-[#0a0a0a] border-b border-[#2a2a2e] px-4 py-3">
        <div className="max-w-[460px] mx-auto flex items-center justify-between">
          <h1 className="text-lg font-bold text-indigo-400">The List</h1>
          <div className="flex items-center gap-3">
            {/* Dark mode toggle */}
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <span className="text-xs font-medium text-slate-400">Mörkt läge</span>
              <div className="relative w-6 h-6 shrink-0">
                <input
                  type="checkbox"
                  checked={darkMode}
                  onChange={(e) => {
                    e.stopPropagation();
                    onToggleDark();
                  }}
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
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(!showMenu);
                }}
                aria-label="Användarmeny"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                  {user?.username?.[0].toUpperCase() || '?'}
                </div>
              </button>

              {showMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-[#17171e] border border-[#2a2a2e] rounded-xl shadow-lg overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-[#2a2a2e]">
                    <p className="font-semibold text-white text-sm">{user?.username}</p>
                    <p className="text-xs text-slate-400">{user?.email}</p>
                  </div>
                  <button
                    className="w-full px-4 py-2 text-left text-white hover:bg-[#2a2a2e] text-sm"
                    onClick={() => {
                      onLogout();
                      setShowMenu(false);
                    }}
                  >
                    Logga ut
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="pt-16 pb-20 px-4">
        {children}
      </main>

      {/* Close menu on outside click */}
      <div
        className={showMenu ? 'fixed inset-0 z-30' : 'hidden'}
        onClick={() => setShowMenu(false)}
      />
    </>
  );
}