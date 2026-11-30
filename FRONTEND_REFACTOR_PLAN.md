# Frontend Refactor Plan

## Mål
Dela upp `App.tsx` (41k chars, ~680 rader) i modulär struktur med separation av ansvar: API, hooks, typer, komponenter.

---

## Steg 1: Typer & API-klient (fundament)

### `src/types/index.ts`
```typescript
export interface User { id: number; username: string; email: string; full_name?: string; last_login?: string; created_at: string; }
export interface List { id: number; name: string; owner_id: number; is_owner?: boolean; item_count?: number; }
export interface Item { id: number; list_id: number; name: string; completed: 0|1; starred: 0|1; created_at: string; created_by?: number; }
export interface Pagination { page: number; limit: number; total: number; totalPages: number; }
export interface ApiResponse<T> { data?: T; error?: string; }
export interface AuthResponse { token: string; user: { id: number; username: string; }; }
export interface AdminStats { user_count: number; list_count: number; item_count: number; }
export interface AdminRecentEvent { id: number; name: string; type: 'user'|'list'|'item'; created_at: string; owner_name: string; }
```

### `src/api/client.ts`
```typescript
const API_BASE = '';

export async function fetchApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(API_BASE + path, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}
```

### `src/api/auth.ts`
```typescript
export const login = (username: string, password: string) => fetchApi<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
export const register = (data: { username: string; email: string; password: string; fullName: string }) => fetchApi<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(data) });
export const me = () => fetchApi<{ user: User }>('/api/auth/me');
```

### `src/api/lists.ts`, `items.ts`, `admin.ts` — analogt

---

## Steg 2: Hooks (state + logik)

### `src/hooks/useAuth.ts`
- `token`, `user`, `login()`, `logout()`, `register()`
- `useEffect` för `me()` vid token-ändring

### `src/hooks/useDarkMode.ts`
- `darkMode`, `toggleDarkMode()`
- localStorage sync

### `src/hooks/useLists.ts`
- `lists`, `loadLists()`, `createList(name)`
- `useCallback` med `[token]`

### `src/hooks/useItems.ts`
- `items`, `loadItems(listId)`, `addItem()`, `toggleItem()`, `toggleStarred()`

### `src/hooks/useAdmin.ts`
- `tab`, `setTab`
- `recent`, `loadRecent(page)`, `pagination`
- `users`, `lists`, `items` med respektive pagination

---

## Steg 3: Komponenter (presentation)

| Fil | Ansvar |
|-----|--------|
| `Layout.tsx` | Header, user menu, dark toggle (kräver `user`, `onLogout`, `darkMode`, `onToggleDark`) |
| `Landing.tsx` | Hero + CTA-knappar |
| `LoginForm.tsx` / `RegisterForm.tsx` | Formulär + anropa hooks |
| `ListsView.tsx` | Lista med "ny lista"-form, klick → navigera |
| `ItemsView.tsx` | Checkbox, star, "ny vara"-form, slutförda-sektion |
| `admin/AdminTabs.tsx` | Tab-navigering |
| `admin/AdminRecent.tsx` | Lista + pagination-kontroller |
| `admin/AdminUsers.tsx` | Tabell med användare |
| `admin/AdminLists.tsx` | Tabell med listor |
| `admin/AdminItems.tsx` | Tabell med varor |

---

## Steg 4: App.tsx (router-logik)

```tsx
function App() {
  const { token, user, view, setView } = useAuth();
  const { darkMode, toggleDarkMode } = useDarkMode();

  if (!token && view !== 'landing' && view !== 'login' && view !== 'register') setView('landing');

  return (
    <div className={page}>
      {view === 'landing' && <Landing onLogin={() => setView('login')} onRegister={() => setView('register')} />}
      {view === 'login' && <LoginForm onSuccess={(u) => { setView(u.username === 'admin' ? 'admin' : 'lists'); }} />}
      {view === 'register' && <RegisterForm onSuccess={(u) => { setView(u.username === 'admin' ? 'admin' : 'lists'); }} />}
      {token && view === 'lists' && <ListsView />}
      {token && view === 'items' && <ItemsView />}
      {token && view === 'admin' && <AdminView />}
      {token && <Layout user={user} darkMode={darkMode} onToggleDark={toggleDarkMode} onLogout={logout} />}
    </div>
  );
}
```

---

## Ordning att bygga i

1. **typer + client + auth-api** (kompilerar först)
2. **useAuth + useDarkMode** (enklaste hooks)
3. **Landing, LoginForm, RegisterForm** (enklaste vyer)
4. **useLists + ListsView** (kärnfunktion)
5. **useItems + ItemsView** (kärnfunktion)
6. **admin-api + useAdmin + admin-komponenter**
7. **App.tsx** sista – byter ut inline-JSX mot importerade komponenter

---

## Test-checklista per steg

- [ ] `npm run build` passerar (tsc + vite)
- [ ] Dev-servern startar utan fel
- [ ] Inloggning → lists → items fungerar
- [ ] Admin: recent pagination (sida 1 → 2 → 1)
- [ ] Dark mode toggle sparar över refresh
- [ ] Inga konsolfel / varningar

---

## Noteringar

- Behåll `vite.config.ts` proxy `/api` → `localhost:8001`
- Tailwind-klasser förblir oförändrade
- Ingen ny dependency – bara refaktorering
- Commits per steg för lätt rollback