import type { Language } from '@/i18n/languages';
import { apiRequest } from '@/lib/api/client';

/** One CarePatch night, as the heart report shows it. */
export type NightSummary = {
  id: string;
  /** Local date the night started, e.g. "2026-10-10". */
  nightOf: string;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  avgHr: number;
  minHr: number;
  maxHr: number;
  hrvMs: number;
  signalPct: number;
  qualityState: 'good' | 'partial' | 'noisy' | 'unusable' | 'unknown';
  eventCount: number;
  seriesIntervalMin: number;
  /** Average heart rate per block of `seriesIntervalMin` minutes; null where no signal. */
  series: (number | null)[];
  /** True until real CarePatch hardware sends nights. */
  simulated: boolean;
};

export type NightEventLabel =
  'fast_heart_rate' | 'slow_heart_rate' | 'premature_beats' | 'signal_lost';

export type NightDetail = NightSummary & {
  device: { model: string; firmware: string; batteryStart: number; batteryEnd: number };
  events: {
    id: string;
    label: NightEventLabel;
    at: string;
    durationSeconds: number;
    beatCount: number | null;
    /** Set from the clinician view. */
    reviewState: 'not_requested' | 'requested' | 'acknowledged' | 'reviewed';
    reviewNote: string | null;
  }[];
};

export type ReportRange = 'night' | 'week' | 'fortnight';

export type ReportSummary = {
  range: ReportRange;
  nightId: string;
  summary: string;
  highlights: string[];
  generatedBy: 'groq' | 'template';
};

/** How many nights each period covers. */
export const RANGE_NIGHTS: Record<ReportRange, number> = { night: 1, week: 7, fortnight: 15 };

export async function fetchNights(): Promise<NightSummary[]> {
  const { nights } = await apiRequest<{ nights: NightSummary[] }>('/carepatch/nights');
  return nights;
}

export function fetchNight(id: string): Promise<NightDetail> {
  return apiRequest<NightDetail>(`/carepatch/nights/${id}`);
}

export function fetchSummary(
  range: ReportRange,
  language: Language,
  nightId?: string,
): Promise<ReportSummary> {
  const query = new URLSearchParams({ range, language, ...(nightId && { nightId }) });
  // The summary is written by a model on first request; allow it a little longer.
  return apiRequest<ReportSummary>(`/carepatch/summary?${query}`, { timeoutMs: 20_000 });
}
