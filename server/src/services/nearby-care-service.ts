import { logger } from '../lib/logger.js';
import { valkey } from '../lib/valkey.js';
import { ApiError } from '../middleware/error-handler.js';
import {
  geocodeArea,
  hospitalsNear,
  PlacesError,
  type OsmHospital,
  type Point,
} from '../places/nominatim.js';

/**
 * Nearby hospitals from OpenStreetMap. Shows name,
 * address and distance only: we never claim bed availability, wait times or
 * that a hospital can treat a heart attack.
 */

/**
 * Start small and widen: Nominatim returns at most 40 matches per box, so in a
 * dense city a large box can miss the nearest hospitals.
 */
const SEARCH_RADII_KM = [3, 8, 25];
const ENOUGH_RESULTS = 5;
const MAX_RESULTS = 15;
/** Map data changes slowly; a day-long cache keeps us well inside Nominatim's usage policy. */
const CACHE_TTL_SECONDS = 24 * 60 * 60;
const DUPLICATE_DISTANCE_KM = 0.3;

export const ATTRIBUTION = 'Hospital data © OpenStreetMap contributors (ODbL)';

export type NearbyHospital = Omit<OsmHospital, 'location'> & {
  lat: number;
  lng: number;
  distanceKm: number;
  /** Opens turn-by-turn directions in the phone's maps app. */
  directionsUrl: string;
};

export type NearbyCare = {
  searchPoint: Point & { label: string | null };
  radiusKm: number;
  hospitals: NearbyHospital[];
  attribution: string;
};

function distanceKm(a: Point, b: Point): number {
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function rank(center: Point, radiusKm: number, found: OsmHospital[]): NearbyHospital[] {
  const ranked = found
    .map(({ location, ...hospital }) => ({
      ...hospital,
      lat: location.lat,
      lng: location.lng,
      distanceKm: Math.round(distanceKm(center, location) * 10) / 10,
      directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`,
    }))
    .filter((hospital) => hospital.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  // The same hospital is often mapped twice (a point and a building outline).
  const unique: NearbyHospital[] = [];
  for (const hospital of ranked) {
    const duplicate = unique.some(
      (kept) =>
        kept.name.toLowerCase() === hospital.name.toLowerCase() &&
        distanceKm(kept, hospital) < DUPLICATE_DISTANCE_KM,
    );
    if (!duplicate) unique.push(hospital);
  }
  return unique.slice(0, MAX_RESULTS);
}

/** Best-effort cache: Valkey being down must never break hospital search. */
async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  try {
    const hit = await valkey.get(key);
    if (hit) return JSON.parse(hit) as T;
  } catch {
    // fall through to a live lookup
  }
  const value = await load();
  valkey.set(key, JSON.stringify(value), 'EX', CACHE_TTL_SECONDS).catch(() => undefined);
  return value;
}

function toApiError(error: unknown): never {
  if (!(error instanceof PlacesError)) throw error;
  logger.warn({ failure: error.failure }, 'hospital search failed');
  throw new ApiError(
    502,
    'PLACES_FAILED',
    'Nearby hospitals could not be loaded. Please try again, or call 112 in an emergency.',
    true,
  );
}

async function searchAround(center: Point, label: string | null): Promise<NearbyCare> {
  // ~1 km grid: nearby searches share cache entries and no exact position is kept.
  const key = `care:hospitals:v2:${center.lat.toFixed(2)}:${center.lng.toFixed(2)}`;
  const { radiusKm, hospitals } = await cached(key, async () => {
    let result = { radiusKm: SEARCH_RADII_KM[0] ?? 3, hospitals: [] as NearbyHospital[] };
    for (const radius of SEARCH_RADII_KM) {
      result = {
        radiusKm: radius,
        hospitals: rank(center, radius, await hospitalsNear(center, radius)),
      };
      if (result.hospitals.length >= ENOUGH_RESULTS) break;
    }
    return result;
  });

  // Distances in a cached entry were measured from that entry's search point; re-measure.
  const remeasured = hospitals
    .map((hospital) => ({
      ...hospital,
      distanceKm: Math.round(distanceKm(center, hospital) * 10) / 10,
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    searchPoint: { ...center, label },
    radiusKm,
    hospitals: remeasured,
    attribution: ATTRIBUTION,
  };
}

export async function hospitalsNearPoint(center: Point): Promise<NearbyCare> {
  try {
    return await searchAround(center, null);
  } catch (error) {
    toApiError(error);
  }
}

export async function hospitalsNearArea(area: string): Promise<NearbyCare> {
  try {
    const key = `care:geocode:v1:${area.trim().toLowerCase()}`;
    const point = await cached(key, () => geocodeArea(area));
    if (!point) {
      throw new ApiError(
        404,
        'AREA_NOT_FOUND',
        'That place could not be found. Try a nearby area or city name.',
      );
    }
    return await searchAround(point, point.label);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    toApiError(error);
  }
}
