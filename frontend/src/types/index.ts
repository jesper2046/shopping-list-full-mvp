export interface User {
  id: number;
  username: string;
  email: string;
  full_name?: string;
  last_login?: string;
  created_at: string;
}

export interface Member {
  id: number;
  username: string;
  email: string;
  created_at: string;
}

export interface List {
  id: number;
  name: string;
  owner_id: number;
  is_owner?: boolean;
  item_count?: number;
  members?: Member[];
}

export interface Item {
  id: number;
  list_id: number;
  name: string;
  completed: 0 | 1;
  starred: 0 | 1;
  created_at: string;
  updated_at: string;
  deleted: boolean;
  dirty: boolean;
  clientId?: string;
  created_by?: number;
  list_name?: string;
}

export interface SearchResult extends Item {
  list_name: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

export interface AuthResponse {
  token: string;
  user: { id: number; username: string };
}

export interface AdminStats {
  user_count: number;
  list_count: number;
  item_count: number;
}

export interface AdminRecentEvent {
  id: number;
  name: string;
  type: 'user' | 'list' | 'item';
  created_at: string;
  owner_name: string;
}

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  full_name?: string;
  last_login?: string;
  created_at: string;
}

export interface AdminList {
  id: number;
  name: string;
  owner_id: number;
  owner_name: string;
  item_count: number;
  created_at: string;
}

export interface AdminItem {
  id: number;
  name: string;
  list_id: number;
  list_name: string;
  owner_id: number;
  owner_name: string;
  completed: 0 | 1;
  starred: 0 | 1;
  created_at: string;
}

export type AdminTab = 'stats' | 'users' | 'lists' | 'items';