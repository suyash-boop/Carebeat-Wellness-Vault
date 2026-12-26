import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { API_BASE_URL } from '@/lib/api/config';
import { appStorage } from '@/lib/storage';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'failed';

type SyncState = {
  status: SyncStatus;
  /** Local changes not yet confirmed by the server. */
  pending: boolean;
  lastSyncedAt: string | null;
  /** The server the last sync reached; a sync to another server does not count. */
  syncedTo: string | null;
};

type SyncActions = {
  markPending: () => void;
  markSyncing: () => void;
  markSynced: () => void;
  markFailed: () => void;
  /** The server lost this install's profile (new server or new sign-in): send it again. */
  markUnsynced: () => void;
};

/** Backup status of the profile. Holds no health data, so plain storage is fine. */
export const useSyncStore = create<SyncState & SyncActions>()(
  persist(
    (set) => ({
      status: 'idle',
      pending: false,
      lastSyncedAt: null,
      syncedTo: null,
      markPending: () => set({ pending: true }),
      markSyncing: () => set({ status: 'syncing' }),
      markSynced: () =>
        set({
          status: 'synced',
          pending: false,
          lastSyncedAt: new Date().toISOString(),
          syncedTo: API_BASE_URL,
        }),
      markFailed: () => set({ status: 'failed' }),
      markUnsynced: () => set({ pending: true, lastSyncedAt: null, syncedTo: null }),
    }),
    {
      name: 'carebeat.profile-sync',
      version: 1,
      storage: appStorage,
      partialize: ({ pending, lastSyncedAt, syncedTo }) => ({ pending, lastSyncedAt, syncedTo }),
    },
  ),
);

/** True when the profile has reached the server this build talks to. */
export const selectSyncedHere = (state: SyncState): boolean =>
  state.lastSyncedAt !== null && state.syncedTo === API_BASE_URL;
