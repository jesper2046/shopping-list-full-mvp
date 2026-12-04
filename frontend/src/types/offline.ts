export type SyncOpType = 'update_item' | 'delete_item';

export interface SyncQueueEntry {
  id: number;
  type: SyncOpType;
  path: string;
  method: string;
  payload: any;
  created_at: string;
  attempts: number;
  last_error: string | null;
  related_client_id: string | null;
}

export interface OfflineStatus {
  isOnline: boolean;
  lastSync: string | null;
  queueLength: number;
}

export interface DbItem {
  id: number;
  clientId: string;
  list_id: number;
  name: string;
  completed: 0 | 1;
  starred: 0 | 1;
  created_at: string;
  updated_at: string;
  deleted: boolean;
  dirty: boolean;
}

export interface DbMeta {
  last_sync: string | null;
  device_id: string | null;
  offline_banner_dismissed: boolean;
}
