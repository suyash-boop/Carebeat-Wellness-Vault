import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { CheckIn } from '@/features/check-in/check-in-api';
import type { Feeling } from '@/features/check-in/feelings';
import { secureStorage } from '@/lib/secure-storage';

/** Keep only the last two weeks on the phone. */
const KEEP_DAYS = 14;

type CheckInState = {
  /** Feelings per local day, e.g. { "2026-10-12": ["fine", "dizzy"] }. */
  byDay: Record<string, Feeling[]>;
  set: (day: string, feelings: Feeling[]) => void;
  /** Adopts the server's copy (e.g. after reinstalling). */
  merge: (checkIns: CheckIn[]) => void;
};

const trim = (byDay: Record<string, Feeling[]>) =>
  Object.fromEntries(
    Object.entries(byDay)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, KEEP_DAYS),
  );

/**
 * Daily check-ins kept on the phone so Home shows today's answer instantly and
 * offline. Health data, so it lives in secure storage.
 */
export const useCheckInStore = create<CheckInState>()(
  persist(
    (set) => ({
      byDay: {},
      set: (day, feelings) =>
        set((state) => ({ byDay: trim({ ...state.byDay, [day]: feelings }) })),
      merge: (checkIns) =>
        set((state) => ({
          byDay: trim({
            ...Object.fromEntries(checkIns.map((c) => [c.day, c.feelings])),
            ...state.byDay,
          }),
        })),
    }),
    { name: 'carebeat.check-ins', storage: secureStorage, version: 1 },
  ),
);
