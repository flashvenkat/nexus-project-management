import type { WorkspaceSnapshot } from '@/types/nexus';
import { createDemoSeed } from '@/data/seed';

const DB_NAME = 'nexus_workspace_db';
const DB_VERSION = 1;
const STORE_NAME = 'snapshots';
const SNAPSHOT_KEY = 'active_workspace';
const LOCAL_STORAGE_KEY = 'nexus_workspace_snapshot_v1';

/**
 * StorageAdapter abstracts persistence so a REST/GraphQL backend
 * can replace local IndexedDB/localStorage later without touching UI code.
 */
export interface StorageAdapter {
  load(): Promise<WorkspaceSnapshot>;
  save(snapshot: WorkspaceSnapshot): Promise<void>;
  reset(): Promise<WorkspaceSnapshot>;
  exportJson(snapshot: WorkspaceSnapshot): string;
}

function hasIndexedDB(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readFromIndexedDB(): Promise<WorkspaceSnapshot | null> {
  if (!hasIndexedDB()) return null;
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SNAPSHOT_KEY);
      req.onsuccess = () => resolve((req.result as WorkspaceSnapshot | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeToIndexedDB(snapshot: WorkspaceSnapshot): Promise<void> {
  if (!hasIndexedDB()) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(snapshot, SNAPSHOT_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Graceful fallback to localStorage mirror below
  }
}

export function readSyncSnapshot(): WorkspaceSnapshot | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkspaceSnapshot;
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.tasks) && Array.isArray(parsed.projects)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeSyncSnapshot(snapshot: WorkspaceSnapshot): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export const localPersistenceAdapter: StorageAdapter = {
  async load(): Promise<WorkspaceSnapshot> {
    const syncData = readSyncSnapshot();
    const idbData = await readFromIndexedDB();
    if (idbData && Array.isArray(idbData.tasks) && Array.isArray(idbData.projects)) {
      writeSyncSnapshot(idbData);
      return idbData;
    }
    if (syncData) {
      await writeToIndexedDB(syncData);
      return syncData;
    }
    const seed = createDemoSeed();
    await this.save(seed);
    return seed;
  },

  async save(snapshot: WorkspaceSnapshot): Promise<void> {
    writeSyncSnapshot(snapshot);
    await writeToIndexedDB(snapshot);
  },

  async reset(): Promise<WorkspaceSnapshot> {
    const fresh = createDemoSeed();
    await this.save(fresh);
    return fresh;
  },

  exportJson(snapshot: WorkspaceSnapshot): string {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        application: 'NEXUS Project Management Workspace',
        ...snapshot,
      },
      null,
      2
    );
  },
};
