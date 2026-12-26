import { apiRequest } from '@/lib/api/client';

/** Mirrors `NearbyCare` in server/src/services/nearby-care-service.ts. */
export type NearbyHospital = {
  id: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  distanceKm: number;
  phone: string | null;
  /** From OpenStreetMap: true/false when mapped, null when unknown. */
  emergency: boolean | null;
  cardiology: boolean;
  directionsUrl: string;
};

export type NearbyCare = {
  searchPoint: { lat: number; lng: number; label: string | null };
  radiusKm: number;
  hospitals: NearbyHospital[];
  attribution: string;
};

const NEARBY_TIMEOUT_MS = 20_000;

export function fetchHospitalsNear(lat: number, lng: number): Promise<NearbyCare> {
  const query = new URLSearchParams({ lat: lat.toFixed(5), lng: lng.toFixed(5) });
  return apiRequest<NearbyCare>(`/care/nearby?${query}`, { timeoutMs: NEARBY_TIMEOUT_MS });
}

export function fetchHospitalsInArea(area: string): Promise<NearbyCare> {
  const query = new URLSearchParams({ area });
  return apiRequest<NearbyCare>(`/care/nearby?${query}`, { timeoutMs: NEARBY_TIMEOUT_MS });
}
