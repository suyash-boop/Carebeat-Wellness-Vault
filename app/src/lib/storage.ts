/**
 * Synchronous key-value persistence for small, non-sensitive app state
 * (language, onboarding progress). Synchronous reads mean persisted state is
 * available on the first render, so there is no loading flash or redirect flicker.
 *
 * On native, expo-sqlite installs a `localStorage` polyfill; on web this import
 * is a no-op and the browser's `localStorage` is used.
 *
 * Health data, contacts and tokens must NOT go here — use expo-secure-store.
 */
import 'expo-sqlite/localStorage/install';

import { createJSONStorage } from 'zustand/middleware';

// The getter throws where `localStorage` is unavailable; zustand then skips persistence.
export const appStorage = createJSONStorage(() => localStorage);
