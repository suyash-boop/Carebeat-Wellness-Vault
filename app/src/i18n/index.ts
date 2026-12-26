import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LANGUAGE, isLanguage, LANGUAGES, type Language } from '@/i18n/languages';
import { en } from '@/i18n/locales/en';
import { hi } from '@/i18n/locales/hi';
import { useSettingsStore } from '@/stores/settings-store';

/** Best guess before the user chooses: the first supported device language. */
export function getDeviceLanguage(): Language {
  const match = getLocales().find((locale) => isLanguage(locale.languageCode));
  return isLanguage(match?.languageCode) ? match.languageCode : DEFAULT_LANGUAGE;
}

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
  },
  lng: useSettingsStore.getState().language ?? getDeviceLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES.map((language) => language.code),
  // Resources are bundled, so initialise synchronously before the first render.
  initAsync: false,
  interpolation: {
    // React already escapes rendered strings.
    escapeValue: false,
  },
});

// Keep i18next in sync with the persisted user choice.
useSettingsStore.subscribe((state, previous) => {
  if (state.language && state.language !== previous.language) {
    void i18n.changeLanguage(state.language);
  }
});

export default i18n;
