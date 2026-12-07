import { fetchApi, fetchWithFallback } from './client';
import type { List, Item, Member, SearchResult } from '../types';

export const getLists = () =>
  fetchWithFallback<{ lists: List[] }>('/api/lists').then(async (result) => {
    if (result.data && !result.fromCache) {
      // Spara listor till IndexedDB för offline-läsning
      const { saveList } = await import('./local');
      const serverLists = result.data.lists || [];
      await Promise.all(serverLists.map((list) => saveList(list)));
    }
    return result;
  });

export const createList = (name: string) =>
  fetchApi<List>('/api/lists', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });

export const deleteList = (listId: number) =>
  fetchApi<void>(`/api/lists/${listId}`, { method: 'DELETE' });

export const getItems = (listId: number) =>
  fetchWithFallback<{ items: Item[] }>(`/api/lists/${listId}/items`);

export const addItem = (listId: number, name: string) =>
  fetchApi<{ item: Item }>(`/api/lists/${listId}/items`, {
    method: 'POST',
    body: JSON.stringify({ name }),
  });

export const updateItem = (
  listId: number,
  itemId: number,
  data: { completed?: 0 | 1; starred?: 0 | 1; name?: string }
) => fetchApi<{ ok: boolean }>(`/api/lists/${listId}/items/${itemId}`, {
  method: 'PATCH',
  body: JSON.stringify(data),
});

export const deleteItem = (listId: number, itemId: number) =>
  fetchApi<void>(`/api/lists/${listId}/items/${itemId}`, { method: 'DELETE' });

export const getListMembers = (listId: number) =>
  fetchApi<{ members: Member[] }>(`/api/lists/${listId}/members`);

export const inviteListMember = (listId: number, username: string) =>
  fetchApi<{ ok: boolean }>(`/api/lists/${listId}/invite`, {
    method: 'POST',
    body: JSON.stringify({ username }),
  });

export const removeListMember = (listId: number, userId: number) =>
  fetchApi<{ ok: boolean }>(`/api/lists/${listId}/members/${userId}`, {
    method: 'DELETE',
  });

export const searchItems = (q: string) =>
  fetchApi<{ results: SearchResult[] }>(`/api/search?q=${encodeURIComponent(q)}`);