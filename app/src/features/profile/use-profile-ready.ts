import { selectSyncedHere, useSyncStore } from '@/features/profile/sync-store';

/**
 * True once the profile has reached this server at least once. Server features
 * that belong to the profile (nights, check-ins) wait for this, so a freshly
 * onboarded install does not ask before its profile exists there.
 */
export function useProfileReady(): boolean {
  return useSyncStore(selectSyncedHere);
}
