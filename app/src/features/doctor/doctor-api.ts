import type { NightEventLabel, NightSummary } from '@/features/heart-report/heart-report-api';
import { apiRequest } from '@/lib/api/client';

/** Clinician view. */
export type ReviewState = 'not_requested' | 'requested' | 'acknowledged' | 'reviewed';

export type SegmentReview = {
  state: ReviewState;
  note: string | null;
  reviewedAt: string | null;
};

export type FlaggedSegment = {
  id: string;
  nightId: string;
  nightOf: string;
  label: NightEventLabel;
  at: string;
  durationSeconds: number;
  beatCount: number | null;
  /** Beat-to-beat range during the segment; null when there was no signal. */
  heartRate: { min: number; max: number } | null;
  qualityState: NightSummary['qualityState'];
  source: 'prototype_rule' | 'reference_annotation' | 'simulated';
  /** Where the 10-second ECG strip that shows this segment starts (s into the night). */
  strip: { startSeconds: number; durationSeconds: number };
  review: SegmentReview;
};

export type ClinicianReview = { nights: NightSummary[]; events: FlaggedSegment[] };

export type ClinicianSummary = {
  nightId: string;
  summary: string;
  highlights: string[];
  generatedBy: 'groq' | 'template';
};

export type EcgStrip = {
  startSeconds: number;
  durationSeconds: number;
  sampleRateHz: number;
  unit: 'uV';
  samples: number[];
  lostRanges: [number, number][];
  earlyBeats: number[];
};

export function fetchClinicianReview(): Promise<ClinicianReview> {
  return apiRequest<ClinicianReview>('/carepatch/review');
}

export function fetchClinicianSummary(): Promise<ClinicianSummary> {
  // Written by a model on first request; allow it a little longer.
  return apiRequest<ClinicianSummary>('/carepatch/review/summary', { timeoutMs: 20_000 });
}

export function fetchEcgStrip(
  nightId: string,
  startSeconds: number,
  durationSeconds: number,
): Promise<EcgStrip> {
  return apiRequest<EcgStrip>(
    `/carepatch/nights/${nightId}/ecg?start=${Math.round(startSeconds)}&duration=${durationSeconds}`,
  );
}

export function saveSegmentReview(
  id: string,
  input: { state: 'reviewed' | 'not_requested'; note?: string | null },
): Promise<SegmentReview> {
  return apiRequest<SegmentReview>(`/carepatch/events/${id}/review`, {
    method: 'PUT',
    body: input,
  });
}
