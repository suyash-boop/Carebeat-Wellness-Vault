import {
  Accuracy,
  getCurrentPositionAsync,
  getForegroundPermissionsAsync,
  getLastKnownPositionAsync,
  requestForegroundPermissionsAsync,
} from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

const LAST_KNOWN_MAX_AGE_MS = 10 * 60_000;
const TIMEOUT_MS = 4_000;

export type SosLocation =
  { state: 'idle' | 'locating' | 'denied' | 'unavailable' } | { state: 'ready'; mapsUrl: string };

async function locate(): Promise<string | null> {
  const recent = await getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS }).catch(
    () => null,
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  const position =
    recent ??
    (await Promise.race([
      getCurrentPositionAsync({ accuracy: Accuracy.Balanced }).catch(() => null),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), TIMEOUT_MS);
      }),
    ]));
  clearTimeout(timer);
  if (!position) return null;
  const { latitude, longitude } = position.coords;
  return `https://maps.google.com/?q=${latitude.toFixed(5)},${longitude.toFixed(5)}`;
}

/**
 * A map link for the family SOS message. Used straight away when location is
 * already allowed; otherwise only after the patient taps "Add my location".
 * Nothing ever waits for it, and it stays on the phone.
 */
export function useSosLocation() {
  const [location, setLocation] = useState<SosLocation>({ state: 'idle' });

  const fetchLocation = useCallback(async () => {
    setLocation({ state: 'locating' });
    const mapsUrl = await locate();
    setLocation(mapsUrl ? { state: 'ready', mapsUrl } : { state: 'unavailable' });
  }, []);

  useEffect(() => {
    let active = true;
    getForegroundPermissionsAsync()
      .then((permission) => {
        if (active && permission.granted) void fetchLocation();
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [fetchLocation]);

  const requestLocation = async () => {
    const permission = await requestForegroundPermissionsAsync().catch(() => null);
    if (!permission?.granted) {
      setLocation({ state: 'denied' });
      return;
    }
    await fetchLocation();
  };

  return { location, requestLocation };
}
