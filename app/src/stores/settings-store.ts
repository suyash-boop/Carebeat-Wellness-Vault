import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Language } from '@/i18n/languages';
import { appStorage } from '@/lib/storage';

type SettingsState = {
  /** `null` until the user explicitly picks a language. */
  language: Language | null;
  onboardingCompletedAt: string | null;
};

type SettingsActions = {
  setLanguage: (language: Language) => void;
  completeOnboarding: () => void;
  restartOnboarding: () => void;
};

const initialState: SettingsState = {
  language: null,
  onboardingCompletedAt: null,
};

export const useSettingsStore = create<SettingsState & SettingsActions>()(
  persist(
    (set) => ({
      ...initialState,
      setLanguage: (language) => set({ language }),
      completeOnboarding: () => set({ onboardingCompletedAt: new Date().toISOString() }),
      restartOnboarding: () => set({ onboardingCompletedAt: null }),
    }),
    {
      name: 'carebeat.settings',
      version: 1,
      storage: appStorage,
      partialize: ({ language, onboardingCompletedAt }): SettingsState => ({
        language,
        onboardingCompletedAt,
      }),
    },
  ),
);

export const selectHasCompletedOnboarding = (state: SettingsState) =>
  state.onboardingCompletedAt !== null;
