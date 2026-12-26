import type { Language } from '@/i18n/languages';

const LOCALES: Record<Language, string> = { en: 'en-IN', hi: 'hi-IN' };

/** "800 m" under a kilometre, otherwise "2.3 km". */
export function formatDistance(km: number, language: Language): string {
  const locale = LOCALES[language];
  if (km < 1) {
    const metres = Math.max(50, Math.round((km * 1000) / 50) * 50);
    return `${metres.toLocaleString(locale)} m`;
  }
  return `${km.toLocaleString(locale, { maximumFractionDigits: 1 })} km`;
}
