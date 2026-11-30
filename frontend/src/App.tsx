import { useState, useEffect, useCallback } from 'react';

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const API = '';

function cx(...parts: string[]): string {
  return parts.join(' ');
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [user, setUser] = useState(null);
  const [view, setView] = useState('landing');
  const [list, setList] = useState(null);
  const [lists, setLists] = useState([]);
  const [items, setItems] = useState([]);
  const [newListName, setNewListName] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [regEmail, setRegEmail] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved !== null ? JSON.parse(saved) : true;
  });

  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
  }, [darkMode]);
  const [adminTab, setAdminTab] = useState('stats');
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [adminAllLists, setAdminAllLists] = useState([]);
  const [adminAllItems, setAdminAllItems] = useState([]);
  const [adminRecent, setAdminRecent] = useState([]);
  const [adminListsPage, setAdminListsPage] = useState(1);
    const [adminListsPagination, setAdminListsPagination] = useState<Pagination | null>(null);
    const [adminUsersPage, setAdminUsersPage] = useState(1);
    const [adminUsersPagination, setAdminUsersPagination] = useState<Pagination | null>(null);
    const [adminItemsPage, setAdminItemsPage] = useState(1);
    const [adminItemsPagination, setAdminItemsPagination] = useState<Pagination | null>(null);
    const [adminRecentPage, setAdminRecentPage] = useState(1);
    const [adminRecentPagination, setAdminRecentPagination] = useState<Pagination | null>(null);
  const [completedExpanded, setCompletedExpanded] = useState(true);

  const cls = (dark: string, light: string) => (darkMode ? dark : light);
  const bgPage = cls('bg-[#0a0a0a]', 'bg-[#f8fafc]');
  const textPage = cls('text-white', 'text-[#0f172a]');
  const bgCard = cls('bg-[#17171e]', 'bg-[#ffffff]');
  const borderCard = cls('border-[#2a2a2e]', 'border-[#e2e8f0]');
  const bgInput = cls('bg-[#17171e]', 'bg-[#ffffff]');
  const borderInput = cls('border-[#3a3a3e]', 'border-[#cbd5e1]');
  const textInput = cls('text-white', 'text-[#0f172a]');
  const textMuted = cls('text-slate-400', 'text-[#64748b]');
  const btnPrimary = 'bg-indigo-600 text-white font-semibold border-none rounded-xl cursor-pointer min-h-[44px] px-4 text-sm hover:bg-indigo-700 transition-all duration-150 shadow-md shadow-indigo-500/20';
  const btnOutline = 'bg-transparent text-indigo-600 border border-indigo-600 font-semibold rounded-xl cursor-pointer min-h-[44px] px-4 text-sm hover:bg-indigo-600/10 transition-all duration-150';
  const inputBase = cx('p-3 px-4 text-sm', borderInput, 'rounded-xl outline-none', bgInput, textInput, 'w-full min-h-[44px] box-border focus:border-indigo-500 transition-colors duration-150');
  const page = cx(bgPage, textPage, 'min-h-[100dvh] w-full flex flex-col items-center pt-0 pb-[calc(20px+env(safe-area-inset-bottom))] px-4 font-sans antialiased md:max-w-[700px] md:mx-auto md:px-6 md:pb-0');
  const card = cx(bgCard, borderCard, 'rounded-xl shadow-lg');

  const auth = async (path: string, body: any) => {
    try {
      const res = await fetch(API + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) return null;
      return data;
    } catch (e) {
      return null;
    }
  };

  useEffect(() => {
    if (token && !user) {
      fetch(API + '/api/auth/me', { headers: { Authorization: 'Bearer ' + token } })
        .then((r) => r.json())
        .then((d) => {
          if (d.user) {
            setUser(d.user);
            if (d.user.username === 'admin') setView('admin');
            else setView('lists');
          } else {
            localStorage.removeItem('token');
            setToken(null);
            setView('landing');
          }
        });
    }
  }, [token, user]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setView('landing');
    setShowUserMenu(false);
  };

  const loadLists = useCallback(async () => {
      const res = await fetch(API + '/api/lists', { headers: { Authorization: 'Bearer ' + token } });
      if (res.ok) { const data = await res.json(); setLists(data.lists || []); }
    }, [token]);

    useEffect(() => {
      if (view === 'lists' && token) {
        loadLists();
      }
    }, [view, loadLists]);

  const createList = async () => {
    if (!newListName) return;
    const res = await fetch(API + '/api/lists', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ name: newListName }),
    });
    if (res.ok) { setNewListName(''); await loadLists(); }
  };

  const loadItems = async (listId: number) => {
    const res = await fetch(API + '/api/lists/' + listId + '/items', { headers: { Authorization: 'Bearer ' + token } });
    if (res.ok) { const data = await res.json(); setItems(data.items || []); }
  };

  const addItem = async () => {
    if (!newItemName || !list) return;
    const res = await fetch(API + '/api/lists/' + list.id + '/items', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ name: newItemName }),
    });
    if (res.ok) { setNewItemName(''); await loadItems(list.id); }
  };

  const toggleItem = async (itemId: number, completed: boolean) => {
    if (!list) return;
    await fetch(API + '/api/lists/' + list.id + '/items/' + itemId, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ completed }),
    });
    await loadItems(list.id);
  };

  const toggleStarred = async (itemId: number, starred: boolean) => {
    if (!list) return;
    await fetch(API + '/api/lists/' + list.id + '/items/' + itemId, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ starred }),
    });
    await loadItems(list.id);
  };

  const loadAdminUsers = useCallback(async (page = 1) => {
    const res = await fetch(API + '/api/admin/users?page=' + page + '&limit=10', { headers: { Authorization: 'Bearer ' + token } });
    if (res.ok) {
      const data = await res.json();
      setAdminUsers(data.users || []);
      setAdminUsersPagination(data.pagination || null);
      setAdminUsersPage(data.pagination?.page || 1);
    }
  }, [token]);

  const loadAdminAllLists = useCallback(async (page = 1) => {
    const res = await fetch(API + '/api/admin/lists?page=' + page + '&limit=10', { headers: { Authorization: 'Bearer ' + token } });
    if (res.ok) {
      const data = await res.json();
      setAdminAllLists(data.lists || []);
      setAdminListsPagination(data.pagination || null);
      setAdminListsPage(data.pagination?.page || 1);
    }
  }, [token]);

  const loadAdminAllItems = useCallback(async (page = 1) => {
    const res = await fetch(API + '/api/admin/items?page=' + page + '&limit=10', { headers: { Authorization: 'Bearer ' + token } });
    if (res.ok) {
      const data = await res.json();
      setAdminAllItems(data.items || []);
      setAdminItemsPagination(data.pagination || null);
      setAdminItemsPage(data.pagination?.page || 1);
    }
  }, [token]);

  const loadAdminRecent = useCallback(async (page = 1) => {
    const res = await fetch(API + '/api/admin/recent?page=' + page + '&limit=10', { headers: { Authorization: 'Bearer ' + token } });
    if (res.ok) {
      const data = await res.json();
      setAdminRecent(data.recent || []);
      setAdminRecentPagination(data.pagination || null);
      setAdminRecentPage(data.pagination?.page || 1);
    }
  }, [token]);

  const loadAdminStats = useCallback(async () => {
      const res = await fetch(API + '/api/admin/stats', { headers: { Authorization: 'Bearer ' + token } });
      if (res.ok) { const data = await res.json(); setAdminStats(data); }
    }, [token]);

    useEffect(() => {
      if (view === 'admin' && adminTab === 'stats') {
        loadAdminRecent();
        loadAdminStats();
      }
    }, [view, adminTab, loadAdminRecent, loadAdminStats]);

  if (view === 'landing') {
      return (
        <div className={page}>
          <div className="max-w-[520px] w-full text-center py-20 px-4">
            <h1 className={cx('mb-2 mt-0 text-3xl font-extrabold', textPage, 'tracking-tight')}>The List</h1>
            <p className={cx('mt-0 text-sm', textMuted)}>Den enkla listan för dig och din familj</p>
            <div className="flex flex-col gap-3 mt-12">
              <button className={btnPrimary} onClick={() => setView('register')}>Skapa konto</button>
              <button className={btnOutline} onClick={() => setView('login')}>Jag har redan ett konto</button>
            </div>
          </div>
        </div>
      );
    }

  if (view === 'login') {
    return (
      <div className={page}>
        <div className="max-w-[440px] w-full py-8 px-4">
          <div className="flex flex-col items-center justify-between gap-4 mb-8">
            <h1 className={cx('mt-0 mb-0 text-xl font-extrabold', textPage, 'tracking-tight')}>The List</h1>
          </div>
          <form className="flex flex-col gap-3 mb-6" onSubmit={async (e) => {
            e.preventDefault();
            const data = await auth('/api/auth/login', { username: loginEmail, password: loginPassword });
            if (data) {
              setToken(data.token);
              setUser(data.user);
              localStorage.setItem('token', data.token);
              if (data.user.username === 'admin') setView('admin');
              else setView('lists');
            }
          }}>
            <input type="text" name="username" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="Användarnamn" className={inputBase} required autoComplete="username" />
            <div className="relative w-full">
              <input name="password" type={showLoginPwd ? 'text' : 'password'} value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Lösenord" className={cx('pr-12 p-3 px-4 text-sm', borderInput, 'rounded-xl outline-none', bgInput, textInput, 'w-full min-h-[44px] focus:border-indigo-500 transition-colors duration-150')} autoComplete="current-password" />
              <button type="button" className={cx('absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none cursor-pointer p-0 w-8 h-8 flex items-center justify-center', textMuted, 'hover:' + textPage, 'transition-colors')} onClick={() => setShowLoginPwd(!showLoginPwd)}>{showLoginPwd ? '🔓' : '🔒'}</button>
            </div>
            <button type="submit" className={btnPrimary}>Logga in</button>
          </form>
          <p className="text-xs text-indigo-500 cursor-pointer text-left px-2 min-h-[40px]">
            Har du inte ett konto?{' '}
            <button type="button" className="text-indigo-500 underline underline-offset-2" onClick={() => setView('register')}>Skapa konto</button>
          </p>
        </div>
      </div>
    );
  }

  if (view === 'register') {
    return (
      <div className={page}>
        <div className="max-w-[440px] w-full py-8 px-4">
          <div className="flex flex-col items-center justify-between gap-4 mb-8">
            <h1 className={cx('mt-0 mb-0 text-xl font-extrabold', textPage, 'tracking-tight')}>The List</h1>
          </div>
          <form className="flex flex-col gap-3 mb-6" onSubmit={async (e) => {
            e.preventDefault();
            const data = await auth('/api/auth/register', { username: regUsername, email: regEmail, password: regPassword, fullName: regFullName });
            if (data) {
              setToken(data.token);
              setUser(data.user);
              localStorage.setItem('token', data.token);
              if (data.user.username === 'admin') setView('admin');
              else setView('lists');
            }
          }}>
            <input type="text" name="username" value={regUsername} onChange={(e) => setRegUsername(e.target.value)} placeholder="Användarnamn" className={inputBase} required autoComplete="username" />
            <input type="text" name="fullName" value={regFullName} onChange={(e) => setRegFullName(e.target.value)} placeholder="För- och efternamn" className={inputBase} required autoComplete="name" />
            <input type="email" name="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="E-post" className={inputBase} required autoComplete="email" />
            <div className="relative w-full">
              <input name="password" type={showRegPwd ? 'text' : 'password'} value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Lösenord" className={cx('pr-12 p-3 px-4 text-sm', borderInput, 'rounded-xl outline-none', bgInput, textInput, 'w-full min-h-[44px] focus:border-indigo-500 transition-colors duration-150')} autoComplete="new-password" />
              <button type="button" className={cx('absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none cursor-pointer p-0 w-8 h-8 flex items-center justify-center', textMuted, 'hover:' + textPage, 'transition-colors')} onClick={() => setShowRegPwd(!showRegPwd)}>{showRegPwd ? '🔓' : '🔒'}</button>
            </div>
            <button type="submit" className={btnPrimary}>Skapa konto</button>
          </form>
          <p className="text-xs text-indigo-500 cursor-pointer text-left px-2 min-h-[40px]">
            Har du redan ett konto?{' '}
            <button type="button" className="text-indigo-500 underline underline-offset-2" onClick={() => setView('login')}>Logga in</button>
          </p>
        </div>
      </div>
    );
  }

  if (view === 'lists') {
    return (
      <div className={page} onClick={() => setShowUserMenu(false)}>
        <header className={cx('px-4 py-4 w-full self-stretch', borderCard)}>
          <div className="flex items-center justify-between w-full self-stretch">
            <div className="flex items-center gap-2">
              <div className={cx('border-2 border-indigo-600', textPage, 'rounded-full flex items-center justify-center w-10 h-10 text-sm font-bold')} onClick={(e) => { e.stopPropagation(); setShowUserMenu(true); }}>{user?.username.charAt(0).toUpperCase()}</div>
              <span className={cx('text-sm font-medium', textPage)}>{user?.full_name}</span>
            </div>
          </div>
          {showUserMenu && (
            <div className="fixed inset-0 flex items-start justify-center z-50 p-6 pt-[25%]">
              <div className={cx(bgCard, borderCard, 'rounded-2xl shadow-2xl w-[320px] p-5')} onClick={(e) => e.stopPropagation()}>
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <div className={cx('border-2 border-indigo-600', textPage, 'rounded-full flex items-center justify-center w-10 h-10 text-sm font-bold')}>{user?.username.charAt(0).toUpperCase()}</div>
                    <div className="flex flex-col gap-0">
                      <div className={cx('text-sm font-medium', textPage)}>{user?.full_name}</div>
                      <div className={cx('text-xs', textMuted)}>@{user?.username}</div>
                    </div>
                  </div>
                  <div className={cx(borderCard, 'pt-3')}>
                    <div className="flex items-center gap-2">
                      <div className={cx('text-xs', textMuted, 'w-[40px]')}>E-post</div>
                      <div className={cx('text-xs', textPage, 'break-all')}>{user?.email}</div>
                    </div>
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer select-none pt-3" onClick={() => setDarkMode(!darkMode)}>
                    <span className={cx('text-xs font-medium', textMuted)}>Mörkt läge</span>
                    <div className="relative w-6 h-6 shrink-0">
                      <input
                          type="checkbox"
                          checked={darkMode}
                          onChange={(e) => e.stopPropagation()}
                          className={cx('w-6 h-6 shrink-0 rounded appearance-none border-2 border-[#3a3a3e] transition-all duration-150', darkMode ? 'bg-indigo-600 border-indigo-600' : 'bg-white')}
                        />
                        {darkMode && (
                          <span className="absolute text-white text-xs font-bold top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">✓</span>
                        )}
                      </div>
                  </label>
                  <button className="mt-6 w-full p-2.5 text-red-400 font-medium text-sm hover:bg-[#17171e] transition-colors rounded-lg border border-[#2a2a2e] hover:border-red-400 text-center" onClick={handleLogout}>Logga ut</button>
                </div>
              </div>
            </div>
          )}
        </header>
        <div className="w-full">
          <ul className="list-none p-0 m-0">
            {lists.map((l: any) => (
              <li key={l.id} className="flex items-center justify-between p-4 px-5 border-b border-[#2a2a2e] text-sm min-h-[52px] hover:bg-[#17171e]/30 transition-colors cursor-pointer" onClick={(e) => { e.stopPropagation(); setList(l); setView('items'); loadItems(l.id); }}>
                <div className="flex items-center gap-3">
                  <div className="bg-[#17171e] border border-[#3a3a3e] rounded-lg p-2 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                  </div>
                  <span className={cx('text-sm font-medium', textPage, 'overflow-hidden truncate')}>{l.name}</span>
                </div>
                <span className="text-xs text-slate-500">{l.item_count || 0} {l.item_count === 1 ? 'uppgift' : 'uppgifter'}</span>
              </li>
            ))}
            {lists.length > 0 ? null : <li className={cx('p-4 px-5 text-center', textMuted, 'text-sm')}>Inga listor än. Skapa din första lista ovan!</li>}
          </ul>
        </div>
        <div className="fixed inset-x-0 bottom-0 w-full border-t border-[#2a2a2e] bg-[#0a0a0a] pb-[calc(20px+env(safe-area-inset-bottom))] pt-4 px-4 md:relative md:mx-auto md:mt-4 md:rounded-2xl md:shadow-xl md:border md:border-[#2a2a2e] md:pb-4 md:inset-x-auto md:static md:w-full md:max-w-[700px]">
          {user?.username !== 'admin' && (
            <div className="flex items-center gap-3">
              <button className="text-slate-400 cursor-pointer p-2 rounded-full hover:bg-[#17171e] transition-colors" onClick={createList}>+</button>
              <input value={newListName} onChange={(e) => setNewListName(e.target.value)} onKeyPress={(e) => { if (e.key === 'Enter') createList(); }} placeholder="Ny lista" className={cx('flex-1 p-3 px-4 text-sm', borderInput, 'rounded-xl outline-none', bgInput, textInput, 'min-h-[44px] focus:border-indigo-500 transition-colors duration-150')} />
            </div>
          )}
        </div>
      </div>
    );
  }

  if (view === 'items') {
    return (
      <div className={page} onClick={() => setShowUserMenu(false)}>
        <button className="flex items-start gap-2 text-indigo-500 font-bold text-lg p-4 min-h-[48px] hover:bg-[#17171e] transition-colors" onClick={() => setView('lists')}>{'<'} Listor</button>
        <div className="px-4 mb-2 w-full">
          <h1 className="mb-0 mt-0 text-3xl font-bold text-indigo-400 tracking-tight leading-none text-left">{list?.name}</h1>
        </div>
        <div className="flex-1 overflow-y-auto overflow-touch w-full px-4 pb-20">
          <div className="space-y-2">
            {items.filter((i: any) => i.completed !== 1).sort((a: any, b: any) => (b.starred || 0) - (a.starred || 0)).map((item: any) => (
              <div key={item.id} className={cx(card, 'p-4 flex items-center justify-between gap-3')}>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={item.completed === 1}
                    onChange={() => toggleItem(item.id, !item.completed)}
                    className="w-6 h-6 cursor-pointer shrink-0 rounded-full appearance-none border-2 border-[#5a5a5e] bg-[#17171e] focus:border-indigo-500 transition-all duration-150"
                  />
                  <span className={cx(textPage)}>{item.name}</span>
                </div>
                <button className="bg-transparent border-none cursor-pointer p-1 min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-indigo-400 transition-colors" onClick={(e) => { e.stopPropagation(); toggleStarred(item.id, item.starred !== 1); }}>
                  {item.starred === 1 ? '★' : '☆'}
                </button>
              </div>
            ))}
            {items.filter((i: any) => i.completed === 1).length > 0 && (
              <div className="border-t border-[#2a2a2e] pt-4 flex items-center justify-between">
                <button className="text-xs text-indigo-500 cursor-pointer hover:text-indigo-400 transition-colors" onClick={() => setCompletedExpanded(!completedExpanded)}>
                  {completedExpanded ? '▲' : '▼'} Slutfört
                </button>
              </div>
            )}
            {completedExpanded && items.filter((i: any) => i.completed === 1).length > 0 && (
              <div className="mt-3 space-y-2">
                {items.filter((i: any) => i.completed === 1).sort((a: any, b: any) => (b.starred || 0) - (a.starred || 0)).map((item: any) => (
                  <div key={item.id} className={cx(card, 'p-4 flex items-center justify-between gap-3', 'opacity-70')}>
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={true}
                        onChange={() => toggleItem(item.id, false)}
                        className="w-6 h-6 shrink-0 rounded-full appearance-none border-2 border-indigo-500 bg-indigo-600 checked:bg-indigo-600 transition-all duration-150"
                      />
                      <span className="line-through text-slate-400">{item.name}</span>
                    </div>
                    <button className="bg-transparent border-none text-indigo-400 cursor-pointer p-1 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-[#17171e] transition-colors" onClick={(e) => { e.stopPropagation(); toggleStarred(item.id, item.starred !== 1); }}>
                      {item.starred === 1 ? '★' : '☆'}
                    </button>
                  </div>
                ))}
              </div>
            )}
            {items.length === 0 && <div className={cx('px-6 py-10 text-center', textMuted, 'text-sm')}>Inga uppgifter än. Lägg till en ovan!</div>}
          </div>
        </div>
        <div className={cx(borderCard, bgPage, 'pt-4 pb-[calc(20px+env(safe-area-inset-bottom))] px-4 fixed inset-x-0 bottom-0 w-full md:relative md:mx-auto md:mt-4 md:rounded-2xl md:shadow-xl md:border md:border-[#2a2a2e] md:pb-4 md:inset-x-auto md:static md:w-full md:max-w-[700px]')}>
          <div className={cx('flex items-center gap-2 px-4 py-3.5', bgCard, borderInput, 'rounded-xl')}>
            <button type="button" onClick={addItem} className="text-indigo-400 font-bold text-xl shrink-0">+</button>
            <input value={newItemName} onChange={(e) => setNewItemName(e.target.value)} onKeyPress={(e) => { if (e.key === 'Enter') addItem(); }} placeholder="Lägg till en uppgift" className={cx('flex-1 bg-transparent', textInput, 'text-base outline-none')} />
          </div>
        </div>
      </div>
    );
  }

  if (view === 'admin') {
    return (
      <div className={page} onClick={() => setShowUserMenu(false)}>
        <header className={cx('px-4 py-4 w-full self-stretch', borderCard)}>
          <div className="flex items-center justify-between w-full self-stretch">
            <div className="flex items-center gap-2">
              <div className={cx('border-2 border-indigo-600', textPage, 'rounded-full flex items-center justify-center w-10 h-10 text-sm font-bold')} onClick={(e) => { e.stopPropagation(); setShowUserMenu(true); }}>{user?.username.charAt(0).toUpperCase()}</div>
              <span className={cx('text-sm font-medium', textPage)}>{user?.full_name}</span>
            </div>
          </div>
          {showUserMenu && (
            <div className="fixed inset-0 flex items-start justify-center z-50 p-6 pt-[25%]">
              <div className={cx(bgCard, borderCard, 'rounded-2xl shadow-2xl w-[320px] p-5')} onClick={(e) => e.stopPropagation()}>
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <div className={cx('border-2 border-indigo-600', textPage, 'rounded-full flex items-center justify-center w-10 h-10 text-sm font-bold')}>{user?.username.charAt(0).toUpperCase()}</div>
                    <div className="flex flex-col gap-0">
                      <div className={cx('text-sm font-medium', textPage)}>{user?.full_name}</div>
                      <div className={cx('text-xs', textMuted)}>@{user?.username}</div>
                    </div>
                  </div>
                  <div className={cx(borderCard, 'pt-3')}>
                    <div className="flex items-center gap-2">
                      <div className={cx('text-xs', textMuted, 'w-[40px]')}>E-post</div>
                      <div className={cx('text-xs', textPage, 'break-all')}>{user?.email}</div>
                    </div>
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer select-none pt-3" onClick={() => setDarkMode(!darkMode)}>
                    <span className={cx('text-xs font-medium', textMuted)}>Mörkt läge</span>
                    <div className="relative w-6 h-6 shrink-0">
                      <input
                          type="checkbox"
                          checked={darkMode}
                          onChange={(e) => e.stopPropagation()}
                          className={cx('w-6 h-6 shrink-0 rounded appearance-none border-2 border-[#3a3a3e] transition-all duration-150', darkMode ? 'bg-indigo-600 border-indigo-600' : 'bg-white')}
                        />
                        {darkMode && (
                          <span className="absolute text-white text-xs font-bold top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">✓</span>
                        )}
                      </div>
                  </label>
                  <button className="mt-6 w-full p-2.5 text-red-400 font-medium text-sm hover:bg-[#17171e] transition-colors rounded-lg border border-[#2a2a2e] hover:border-red-400 text-center" onClick={handleLogout}>Logga ut</button>
                </div>
              </div>
            </div>
          )}
        </header>
        <div className="max-w-2xl w-full py-4 px-4">
          <h1 className={cx('text-xl font-bold', textPage, 'mb-8')}>Admin – dashboard</h1>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className={cx('flex-1', bgCard, borderCard, 'rounded-xl p-5')}>
              <div className={cx('text-xs font-medium', textMuted, 'uppercase tracking-wider')}>Användare</div>
              <div className={cx('text-3xl font-bold', textPage)}>{adminStats?.user_count ?? 0}</div>
            </div>
            <div className={cx('flex-1', bgCard, borderCard, 'rounded-xl p-5')}>
              <div className={cx('text-xs font-medium', textMuted, 'uppercase tracking-wider')}>Listor</div>
              <div className={cx('text-3xl font-bold', textPage)}>{adminStats?.list_count ?? 0}</div>
            </div>
            <div className={cx('flex-1', bgCard, borderCard, 'rounded-xl p-5')}>
              <div className={cx('text-xs font-medium', textMuted, 'uppercase tracking-wider')}>Varor</div>
              <div className={cx('text-3xl font-bold', textPage)}>{adminStats?.item_count ?? 0}</div>
            </div>
          </div>
          <div className="flex flex-col md:flex-row gap-2 mb-6 border-b border-[#2a2a2e] pb-2">
            <button
              onClick={() => { setAdminTab('stats'); loadAdminRecent(); }}
              className={cx('flex-1', bgCard, borderCard, 'rounded-xl p-3 text-left transition-colors', adminTab === 'stats' ? 'border-indigo-500 bg-indigo-500/10' : 'border-transparent hover:bg-indigo-500')}
            >
              <div className={cx('text-lg font-bold', adminTab === 'stats' ? 'text-indigo-400' : textPage, 'mb-1')}>Översikt</div>
              <div className={cx('text-xs', textMuted)}>Statistik och snabbåtgärder</div>
            </button>
            <button
              onClick={() => { setAdminTab('users'); loadAdminUsers(); }}
              className={cx('flex-1', bgCard, borderCard, 'rounded-xl p-3 text-left transition-colors', adminTab === 'users' ? 'border-indigo-500 bg-indigo-500/10' : 'border-transparent hover:bg-indigo-500')}
            >
              <div className={cx('text-lg font-bold', adminTab === 'users' ? 'text-indigo-400' : textPage, 'mb-1')}>Användare</div>
              <div className={cx('text-xs', textMuted)}>Se alla användare</div>
            </button>
            <button
              onClick={() => { setAdminTab('lists'); loadAdminAllLists(); }}
              className={cx('flex-1', bgCard, borderCard, 'rounded-xl p-3 text-left transition-colors', adminTab === 'lists' ? 'border-indigo-500 bg-indigo-500/10' : 'border-transparent hover:bg-indigo-500')}
            >
              <div className={cx('text-lg font-bold', adminTab === 'lists' ? 'text-indigo-400' : textPage, 'mb-1')}>Alla listor</div>
              <div className={cx('text-xs', textMuted)}>Se alla listor i systemet</div>
            </button>
            <button
              onClick={() => { setAdminTab('items'); loadAdminAllItems(); }}
              className={cx('flex-1', bgCard, borderCard, 'rounded-xl p-3 text-left transition-colors', adminTab === 'items' ? 'border-indigo-500 bg-indigo-500/10' : 'border-transparent hover:bg-indigo-500')}
            >
              <div className={cx('text-lg font-bold', adminTab === 'items' ? 'text-indigo-400' : textPage, 'mb-1')}>Alla varor</div>
              <div className={cx('text-xs', textMuted)}>Se de senaste varorna</div>
            </button>
          </div>
          {adminTab === 'stats' && (
            <div className="space-y-6">
              <h2 className={cx('text-lg font-bold', textPage, 'mb-3')}>Senaste händelser</h2>
              {adminRecent.length === 0 && (
                <div className={cx('text-center py-8', textMuted, 'text-sm')}>Inga händelser</div>
              )}
              {adminRecent.length > 0 && (
                <div className="space-y-2">
                  {adminRecent.map((e: any) => (
                    <div key={e.id + '-' + e.type} className={cx(bgCard, borderCard, 'rounded-xl p-3 flex items-center justify-between')}>
                      <div>
                        <div className={cx('text-sm font-bold', textPage)}>{e.name}</div>
                        <div className={cx('text-xs', textMuted)}>
                          {e.type === 'user' ? 'Ny användare' : e.type === 'list' ? 'Ny lista' : 'Ny vara'} · av {e.owner_name}
                        </div>
                      </div>
                      <div className={cx('text-xs', textMuted)}>
                        {new Date(e.created_at).toLocaleString('sv-SE')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {adminRecentPagination && (
                <div className="mt-6 flex items-center justify-between gap-4">
                  <button onClick={() => loadAdminRecent(adminRecentPagination.page - 1)} disabled={adminRecentPagination.page <= 1} className={cx('px-4 py-2 rounded-lg text-sm font-medium transition-colors', adminRecentPagination.page <= 1 ? 'text-slate-500 bg-transparent cursor-not-allowed' : 'text-indigo-400 hover:bg-indigo-500')}>
                    ← Föregående
                  </button>
                  <span className={cx('text-sm', textMuted)}>Sida {adminRecentPagination.page} av {adminRecentPagination.totalPages}</span>
                  <button onClick={() => loadAdminRecent(adminRecentPagination.page + 1)} disabled={adminRecentPagination.page >= adminRecentPagination.totalPages} className={cx('px-4 py-2 rounded-lg text-sm font-medium transition-colors', adminRecentPagination.page >= adminRecentPagination.totalPages ? 'text-slate-500 bg-transparent cursor-not-allowed' : 'text-indigo-400 hover:bg-indigo-500')}>
                    Nästa →
                  </button>
                </div>
              )}
            </div>
          )}
          {adminTab === 'users' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className={cx('text-lg font-bold', textPage)}>Alla användare</h2>
                <button onClick={() => loadAdminUsers()} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">Uppdatera</button>
              </div>
              {adminUsers.length === 0 && (
                <div className={cx('text-center py-10', textMuted, 'text-sm')}>Inga användare hittades</div>
              )}
              {adminUsers.length > 0 && (
                <div className="space-y-3">
                  {adminUsers.map((u: any) => (
                    <div key={u.id} className={cx(bgCard, borderCard, 'rounded-xl p-4 flex items-center justify-between')}>
                      <div>
                        <div className={cx('text-sm font-bold', textPage)}>{u.username}</div>
                        <div className={cx('text-xs', textMuted)}>{u.email}</div>
                        {u.full_name && <div className={cx('text-xs', textMuted)}>{u.full_name}</div>}
                      </div>
                      <div className="text-right">
                        <div className={cx('text-xs', textMuted)}>{u.last_login ? new Date(u.last_login).toLocaleString('sv-SE') : 'Aldrig inloggad'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {adminTab === 'lists' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className={cx('text-lg font-bold', textPage)}>Alla listor</h2>
                <button onClick={() => loadAdminAllLists(adminListsPage)} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">Uppdatera</button>
              </div>
              {adminAllLists.length === 0 && (
                <div className={cx('text-center py-10', textMuted, 'text-sm')}>Inga listor hittades</div>
              )}
              {adminAllLists.length > 0 && (
                <div className="space-y-3">
                  {adminAllLists.map((l: any) => (
                    <div key={l.id} className={cx(bgCard, borderCard, 'rounded-xl p-4 flex items-center justify-between')}>
                      <div>
                        <div className={cx('text-sm font-bold', textPage)}>{l.name}</div>
                        <div className={cx('text-xs', textMuted)}>Ägare: {l.owner_name}</div>
                      </div>
                      <div className="text-right">
                        <div className={cx('text-sm font-bold', textPage)}>{l.item_count} vara{l.item_count !== 1 ? 'r' : ''}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {adminListsPagination && (
                <div className="mt-6 flex items-center justify-between gap-4">
                  <button onClick={() => loadAdminAllLists(adminListsPagination.page - 1)} disabled={adminListsPagination.page <= 1} className={cx('px-4 py-2 rounded-lg text-sm font-medium transition-colors', adminListsPagination.page <= 1 ? 'text-slate-500 bg-transparent cursor-not-allowed' : 'text-indigo-400 hover:bg-indigo-500')}>
                    ← Föregående
                  </button>
                  <span className={cx('text-sm', textMuted)}>Sida {adminListsPagination.page} av {adminListsPagination.totalPages}</span>
                  <button onClick={() => loadAdminAllLists(adminListsPagination.page + 1)} disabled={adminListsPagination.page >= adminListsPagination.totalPages} className={cx('px-4 py-2 rounded-lg text-sm font-medium transition-colors', adminListsPagination.page >= adminListsPagination.totalPages ? 'text-slate-500 bg-transparent cursor-not-allowed' : 'text-indigo-400 hover:bg-indigo-500')}>
                    Nästa →
                  </button>
                </div>
              )}
            </div>
          )}
          {adminTab === 'items' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className={cx('text-lg font-bold', textPage)}>Alla varor</h2>
                <button onClick={() => loadAdminAllItems(adminItemsPage)} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">Uppdatera</button>
              </div>
              {adminAllItems.length === 0 && (
                <div className={cx('text-center py-10', textMuted, 'text-sm')}>Inga varor hittades</div>
              )}
              {adminAllItems.length > 0 && (
                <div className="space-y-3">
                  {adminAllItems.map((i: any) => (
                    <div key={i.id} className={cx(bgCard, borderCard, 'rounded-xl p-4 flex items-center justify-between')}>
                      <div>
                        <div className={cx('text-sm font-bold', textPage)}>{i.name}</div>
                        <div className={cx('text-xs', textMuted)}>Lista: {i.list_name} · {i.owner_name}</div>
                      </div>
                      <div className={cx('text-xs', i.completed === 1 ? 'text-green-500' : textMuted)}>{i.completed === 1 ? '✓ Klart' : '○ Ej klart'}</div>
                    </div>
                  ))}
                </div>
              )}
              {adminItemsPagination && (
                <div className="mt-6 flex items-center justify-between gap-4">
                  <button onClick={() => loadAdminAllItems(adminItemsPagination.page - 1)} disabled={adminItemsPagination.page <= 1} className={cx('px-4 py-2 rounded-lg text-sm font-medium transition-colors', adminItemsPagination.page <= 1 ? 'text-slate-500 bg-transparent cursor-not-allowed' : 'text-indigo-400 hover:bg-indigo-500')}>
                    ← Föregående
                  </button>
                  <span className={cx('text-sm', textMuted)}>Sida {adminItemsPagination.page} av {adminItemsPagination.totalPages}</span>
                  <button onClick={() => loadAdminAllItems(adminItemsPagination.page + 1)} disabled={adminItemsPagination.page >= adminItemsPagination.totalPages} className={cx('px-4 py-2 rounded-lg text-sm font-medium transition-colors', adminItemsPagination.page >= adminItemsPagination.totalPages ? 'text-slate-500 bg-transparent cursor-not-allowed' : 'text-indigo-400 hover:bg-indigo-500')}>
                    Nästa →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return <div />;
};

export default App;
