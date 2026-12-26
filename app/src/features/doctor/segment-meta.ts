import type { IconName } from '@/components/ui/icon';
import type { Accent } from '@/constants/theme';
import type { NightEventLabel } from '@/features/heart-report/heart-report-api';

/** How each kind of flagged segment is drawn in the clinician view. */
export const SEGMENT_META: Record<NightEventLabel, { icon: IconName; accent: Accent }> = {
  fast_heart_rate: { icon: 'rateUp', accent: 'rose' },
  slow_heart_rate: { icon: 'rateDown', accent: 'sky' },
  premature_beats: { icon: 'ecg', accent: 'peach' },
  signal_lost: { icon: 'signalLost', accent: 'neutral' },
};

const LOCALE = 'en-IN';

/** "Night of Sun 11 Oct · 1:51 am": the night it belongs to, and the clock time. */
export function segmentWhen(nightOf: string, at: string): string {
  const night = new Intl.DateTimeFormat(LOCALE, {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(`${nightOf}T00:00:00Z`));
  const time = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' }).format(
    new Date(at),
  );
  return `${night} · ${time}`;
}

/** "Sun 11 Oct, 9:12 pm" for when a review was saved. */
export function reviewedWhen(at: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(at));
}

/** "45 s" under two minutes, otherwise "4 min". */
export function segmentLength(seconds: number): string {
  return seconds < 120 ? `${seconds} s` : `${Math.round(seconds / 60)} min`;
}
