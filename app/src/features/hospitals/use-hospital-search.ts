import {
  Accuracy,
  getCurrentPositionAsync,
  getLastKnownPositionAsync,
  requestForegroundPermissionsAsync,
  type LocationObject,
} from 'expo-location';
import { useState } from 'react';

import {
  fetchHospitalsInArea,
  fetchHospitalsNear,
  type NearbyCare,
} from '@/features/hospitals/hospitals-api';
import { useHospitalsStore } from '@/features/hospitals/hospitals-store';
import { ApiRequestError } from '@/lib/api/client';

export type HospitalSearchState = 'idle' | 'locating' | 'searching';

export type HospitalSearchError =
  | 'permission' // location access denied: offer the area search
  | 'location' // permission granted but no fix (GPS off, indoors)
  | 'not_found' // typed area not recognised
  | 'failed'; // offline or service down

/** A fix this recent is plenty for "nearest hospital", and instant. */
const LAST_KNOWN_MAX_AGE_MS = 10 * 60 * 1000;
const LOCATION_TIMEOUT_MS = 15_000;

async function currentPosition(): Promise<LocationObject> {
  const recent = await getLastKnownPositionAsync({
    maxAge: LAST_KNOWN_MAX_AGE_MS,
    requiredAccuracy: 1_000,
  }).catch(() => null);
  if (recent) return recent;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Location timed out')), LOCATION_TIMEOUT_MS);
  });
  try {
    return await Promise.race([getCurrentPositionAsync({ accuracy: Accuracy.Balanced }), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Finds hospitals near the phone (location is asked for only when the patient
 * presses the button) or near a typed area. Results are saved on the phone.
 */
export function useHospitalSearch() {
  const save = useHospitalsStore((state) => state.save);
  const [state, setState] = useState<HospitalSearchState>('idle');
  const [error, setError] = useState<HospitalSearchError | null>(null);

  const finish = (result: NearbyCare, areaLabel: string | null) => {
    save({
      hospitals: result.hospitals,
      areaLabel,
      attribution: result.attribution,
      savedAt: new Date().toISOString(),
    });
  };

  const run = async (task: () => Promise<void>) => {
    if (state !== 'idle') return;
    setError(null);
    try {
      await task();
    } catch (caught) {
      setError(
        caught instanceof ApiRequestError && caught.code === 'AREA_NOT_FOUND'
          ? 'not_found'
          : 'failed',
      );
    } finally {
      setState('idle');
    }
  };

  const searchNearMe = () =>
    run(async () => {
      setState('locating');
      const permission = await requestForegroundPermissionsAsync().catch(() => null);
      if (!permission?.granted) {
        setError('permission');
        return;
      }
      let position: LocationObject;
      try {
        position = await currentPosition();
      } catch {
        setError('location');
        return;
      }
      setState('searching');
      const { latitude, longitude } = position.coords;
      finish(await fetchHospitalsNear(latitude, longitude), null);
    });

  const searchArea = (area: string) =>
    run(async () => {
      const trimmed = area.trim();
      if (trimmed.length < 2) return;
      setState('searching');
      const result = await fetchHospitalsInArea(trimmed);
      finish(result, result.searchPoint.label ?? trimmed);
    });

  return { state, error, searchNearMe, searchArea };
}
