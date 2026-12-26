import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { NearbyHospital } from '@/features/hospitals/hospitals-api';
import { appStorage } from '@/lib/storage';

/** At most this many hospitals are shared with the assistant. */
const ASSISTANT_HOSPITALS = 5;
const ASSISTANT_EMERGENCY = 2;

export type SavedSearch = {
  hospitals: NearbyHospital[];
  /** Typed area name, or null when the phone's location was used. */
  areaLabel: string | null;
  attribution: string;
  savedAt: string;
};

type HospitalsState = {
  saved: SavedSearch | null;
  save: (search: SavedSearch) => void;
  clear: () => void;
};

/**
 * The last hospital search, kept on the phone so the Get Help screen and the
 * assistant can use it without asking for location again. The search point's
 * coordinates are not kept.
 */
export const useHospitalsStore = create<HospitalsState>()(
  persist(
    (set) => ({
      saved: null,
      save: (search) => set({ saved: search }),
      clear: () => set({ saved: null }),
    }),
    { name: 'carebeat.hospitals', storage: appStorage, version: 1 },
  ),
);

/**
 * OpenStreetMap is community-edited and occasionally contains junk entries.
 * The short, high-stakes lists (Get Help, the assistant) only use entries whose
 * names read as a healthcare facility; the full list shows everything.
 */
const HEALTHCARE_NAME =
  /hospital|clinic|nursing|medical|medicare|health|care|cent(?:re|er)|institute|maternity|dispensary|sanatorium|infirmary|अस्पताल|चिकित्सालय|हॉस्पिटल/i;

export const looksLikeHospital = (hospital: NearbyHospital) => HEALTHCARE_NAME.test(hospital.name);

/**
 * The nearest `size` recognisable hospitals, making room for up to
 * `emergencySlots` with a listed emergency department. Nearest first.
 */
export function shortlist(
  hospitals: NearbyHospital[],
  size: number,
  emergencySlots = 1,
): NearbyHospital[] {
  const candidates = hospitals.filter(looksLikeHospital);
  const emergency = candidates
    .filter((hospital) => hospital.emergency === true)
    .slice(0, emergencySlots);
  const rest = candidates.filter((hospital) => !emergency.includes(hospital));
  return [...emergency, ...rest.slice(0, Math.max(0, size - emergency.length))].sort(
    (a, b) => a.distanceKm - b.distanceKm,
  );
}

/** What the assistant may know: names, distances and listed features only. */
export function hospitalsForAssistant(saved: SavedSearch | null) {
  if (!saved) return [];
  return shortlist(saved.hospitals, ASSISTANT_HOSPITALS, ASSISTANT_EMERGENCY).map(
    ({ name, distanceKm, emergency, cardiology }) => ({ name, distanceKm, emergency, cardiology }),
  );
}
