import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useProfileStore } from '@/features/profile/profile-store';
import { syncProfileNow } from '@/features/profile/profile-sync';
import { selectSyncedHere, useSyncStore } from '@/features/profile/sync-store';
import { onDeviceReRegistered } from '@/lib/api/client';
import { selectHasCompletedOnboarding, useSettingsStore } from '@/stores/settings-store';

/** Wait for edits to settle before syncing (forms change state on every keystroke). */
const DEBOUNCE_MS = 1_500;
const RETRY_AFTER_FAILURE_MS = 30_000;

/** Calls `onChange` for any profile edit or language switch. */
function subscribeToProfileChanges(onChange: () => void): () => void {
  const unsubscribeProfile = useProfileStore.subscribe(onChange);
  const unsubscribeLanguage = useSettingsStore.subscribe((state, previous) => {
    if (state.language !== previous.language) onChange();
  });
  return () => {
    unsubscribeProfile();
    unsubscribeLanguage();
  };
}

/**
 * Keeps the server copy of the profile up to date. Mounted once at the root.
 * Every local change marks the profile pending; once onboarding is complete,
 * pending changes are pushed after a short debounce, when the app returns to
 * the foreground, and again after a failure.
 */
export function useProfileSync() {
  const hasCompletedOnboarding = useSettingsStore(selectHasCompletedOnboarding);

  // Track changes at all times, including edits made while re-running setup.
  useEffect(() => subscribeToProfileChanges(() => useSyncStore.getState().markPending()), []);

  useEffect(() => {
    if (!hasCompletedOnboarding) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = (delayMs: number) => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        await syncProfileNow();
        if (useSyncStore.getState().status === 'failed') schedule(RETRY_AFTER_FAILURE_MS);
      }, delayMs);
    };

    const syncState = useSyncStore.getState();
    if (syncState.pending || !selectSyncedHere(syncState)) schedule(0);

    const unsubscribe = subscribeToProfileChanges(() => schedule(DEBOUNCE_MS));
    // A new sign-in means a new, empty account on the server: send the profile again.
    const unsubscribeReRegistered = onDeviceReRegistered(() => {
      useSyncStore.getState().markUnsynced();
      schedule(0);
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active' && useSyncStore.getState().pending) schedule(0);
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
      unsubscribeReRegistered();
      appState.remove();
    };
  }, [hasCompletedOnboarding]);
}
