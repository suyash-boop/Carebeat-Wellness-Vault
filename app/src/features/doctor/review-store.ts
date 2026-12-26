import { create } from 'zustand';

import type { FlaggedSegment, SegmentReview } from '@/features/doctor/doctor-api';

type ReviewStore = {
  /** Reviews saved in this session, so every screen shows them without refetching. */
  saved: Record<string, SegmentReview>;
  set: (id: string, review: SegmentReview) => void;
};

export const useReviewStore = create<ReviewStore>()((set) => ({
  saved: {},
  set: (id, review) => set((state) => ({ saved: { ...state.saved, [id]: review } })),
}));

/** The segment's latest review: saved here if changed since loading, otherwise as loaded. */
export function useSegmentReview(segment: FlaggedSegment): SegmentReview {
  return useReviewStore((state) => state.saved[segment.id]) ?? segment.review;
}

export function useReviewedCount(segments: FlaggedSegment[]): number {
  const saved = useReviewStore((state) => state.saved);
  return segments.filter((s) => (saved[s.id] ?? s.review).state === 'reviewed').length;
}
