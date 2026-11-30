import { fetchApi } from './client';
import type { List, Item } from '../types';

export const getLists = () => fetchApi<{ lists: List[] }>('/api/lists');

export const createList = (name: string) =>
  fetchApi<{ list: List }>('/api/lists', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });

export const deleteList = (listId: number) =>
  fetchApi<void>(`/api/lists/${listId}`, { method: 'DELETE' });

export const getItems = (listId: number) =>
  fetchApi<{ items: Item[] }>(`/api/lists/${listId}/items`);

export const addItem = (listId: number, name: string) =>
  fetchApi<{ item: Item }>(`/api/lists/${listId}/items`, {
    method: 'POST',
    body: JSON.stringify({ name }),
  });

export const updateItem = (
  listId: number,
  itemId: number,
  data: { completed?: 0 | 1; starred?: 0 | 1; name?: string }
) =>
  fetchApi<{ item: Item }>(`/api/lists/${listId}/items/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

export const deleteItem = (listId: number, itemId: number) =>
  fetchApi<void>(`/api/lists/${listId}/items/${itemId}`, { method: 'DELETE' });