/**
 * Pushes the on-device profile to the API. The phone is the source of truth
 * (SOS must work offline); the server copy powers the assistant and backups.
 */
import { useProfileStore, type ProfileState } from '@/features/profile/profile-store';
import { useSyncStore } from '@/features/profile/sync-store';
import { DEFAULT_LANGUAGE, isLanguage, type Language } from '@/i18n/languages';
import { apiRequest } from '@/lib/api/client';
import { API_BASE_URL } from '@/lib/api/config';
import { useSettingsStore } from '@/stores/settings-store';

/** Matches the API's `PUT /profile` contract (server/src/contracts/profile.ts). */
export function toProfilePayload(profile: ProfileState, language: Language) {
  if (!profile.basics) return null;
  return {
    language,
    isDemo: profile.isDemo,
    basics: profile.basics,
    health: profile.health,
    careNote: profile.careNote,
    medicines: profile.medicines.map(({ id, ...medicine }) => ({ clientId: id, ...medicine })),
    contacts: profile.contacts.map(({ id, ...contact }) => ({ clientId: id, ...contact })),
  };
}

let inFlight: Promise<void> | null = null;
let rerunRequested = false;

/** Sends the latest snapshot. Concurrent calls coalesce into one follow-up run. */
export function syncProfileNow(): Promise<void> {
  if (inFlight) {
    rerunRequested = true;
    return inFlight;
  }

  inFlight = (async () => {
    const sync = useSyncStore.getState();
    const settingsLanguage = useSettingsStore.getState().language;
    const payload = toProfilePayload(
      useProfileStore.getState(),
      isLanguage(settingsLanguage) ? settingsLanguage : DEFAULT_LANGUAGE,
    );
    if (!payload || !API_BASE_URL) return;

    sync.markSyncing();
    try {
      await apiRequest('/profile', { method: 'PUT', body: payload });
      // Only clear "pending" if nothing changed while the request was in flight.
      if (!rerunRequested) useSyncStore.getState().markSynced();
    } catch (error) {
      useSyncStore.getState().markFailed();
      if (__DEV__) console.warn('[profile-sync] failed', error);
    }
  })().finally(() => {
    inFlight = null;
    if (rerunRequested) {
      rerunRequested = false;
      void syncProfileNow();
    }
  });

  return inFlight;
}
