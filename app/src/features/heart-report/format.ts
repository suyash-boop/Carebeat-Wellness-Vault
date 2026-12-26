import type { Language } from '@/i18n/languages';

const LOCALES: Record<Language, string> = { en: 'en-IN', hi: 'hi-IN' };

/** ISO timestamp → "11:18 pm" in the phone's time zone. */
export function formatTime(iso: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], { hour: 'numeric', minute: '2-digit' }).format(
    new Date(iso),
  );
}

/** "2026-10-10" → "Sat, 10 Oct". The date is a calendar date, so no time zone shift. */
export function formatNightDate(
  nightOf: string,
  language: Language,
  style: 'short' | 'long' = 'short',
) {
  return new Intl.DateTimeFormat(LOCALES[language], {
    timeZone: 'UTC',
    weekday: style === 'long' ? 'long' : 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(`${nightOf}T00:00:00Z`));
}

/** "2026-10-10" → "S" style single-letter weekday for chart axes. */
export function weekdayInitial(nightOf: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], { timeZone: 'UTC', weekday: 'narrow' }).format(
    new Date(`${nightOf}T00:00:00Z`),
  );
}

export function formatDuration(minutes: number, language: Language): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return language === 'hi' ? `${h} घं ${m} मि` : `${h}h ${m}m`;
}

export const average = (values: number[]) =>
  values.length === 0 ? 0 : Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
