import { getItems as localGetItems } from './local';

// API_BASE is set at build time via NEXT_PUBLIC_API_URL Vite env var
const API_BASE = import.meta.env.NEXT_PUBLIC_API_URL || '';

export async function fetchApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  
  const res = await fetch(API_BASE + path, { ...options, headers, credentials: 'include' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    const error = new Error(err.error || `HTTP ${res.status}`) as Error & { status: number };
    error.status = res.status;
    throw error;
  }
  return res.json();
}

export async function fetchWithFallback<T>(
  path: string,
  options: RequestInit = {},
): Promise<{ data: T | null; fromCache: boolean; error: Error | null }> {
  try {
    const data = await fetchApi<T>(path, options);
    return { data, fromCache: false, error: null };
  } catch (err: any) {
    // För GET /api/lists/:id/items: returnera cachade varor från IndexedDB
    const isGetItems = path.match(/\/api\/lists\/(\d+)\/items$/) && !options.method;
    if (isGetItems) {
      const listId = parseInt(path.match(/\/api\/lists\/(\d+)\/items$/)?.[1] ?? '0', 10);
      try {
        const localItems = await localGetItems(listId);
        return { data: { items: localItems } as T, fromCache: true, error: null };
      } catch (localErr) {
        return { data: null, fromCache: false, error: err };
      }
    }

    // För GET /api/lists: returnera cachade listor från IndexedDB
    const isGetLists = path === '/api/lists' && !options.method;
    if (isGetLists) {
      try {
        const { getLists: localGetLists } = await import('./local');
        const localLists = await localGetLists();
        return { data: { lists: localLists } as T, fromCache: true, error: null };
      } catch (localErr) {
        return { data: null, fromCache: false, error: err };
      }
    }

    // För övriga fel (PATCH/DELETE etc.): returnera fel, uppköraren hanterar kö
    return { data: null, fromCache: false, error: err };
  }
}