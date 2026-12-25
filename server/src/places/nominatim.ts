import { env } from '../config/env.js';

/**
 * OpenStreetMap Nominatim client (https://nominatim.org/release-docs/latest/api/Search/).
 * Free and keyless. The public instance's usage policy asks for at most one
 * request per second and an identifying User-Agent; callers should cache.
 */

const MIN_INTERVAL_MS = 1_100;

export class PlacesError extends Error {
  constructor(
    readonly failure: 'timeout' | 'network' | 'http' | 'invalid_output',
    message: string,
  ) {
    super(message);
    this.name = 'PlacesError';
  }
}

// Serialise requests so this process never exceeds one request per second.
let queue: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;

function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequestAt = Date.now();
    return task();
  });
  queue = run.catch(() => undefined);
  return run;
}

async function search(params: Record<string, string>): Promise<unknown[]> {
  const url = new URL('/search', env.NOMINATIM_URL);
  url.search = new URLSearchParams({ format: 'jsonv2', ...params }).toString();

  return throttled(async () => {
    const signal = AbortSignal.timeout(env.PLACES_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { 'User-Agent': env.PLACES_USER_AGENT, 'Accept-Language': 'en' },
        signal,
      });
    } catch (error) {
      if (signal.aborted) throw new PlacesError('timeout', 'Nominatim timed out');
      throw new PlacesError('network', error instanceof Error ? error.message : 'Network error');
    }
    if (!response.ok) {
      throw new PlacesError('http', `Nominatim returned HTTP ${response.status}`);
    }
    const payload: unknown = await response.json().catch(() => null);
    if (!Array.isArray(payload))
      throw new PlacesError('invalid_output', 'Nominatim returned no list');
    return payload;
  });
}

export type Point = { lat: number; lng: number };

type NominatimPlace = {
  osm_type?: string;
  osm_id?: number;
  lat?: string;
  lon?: string;
  category?: string;
  type?: string;
  name?: string;
  display_name?: string;
  address?: Record<string, string>;
  extratags?: Record<string, string> | null;
};

export type OsmHospital = {
  id: string;
  name: string;
  address: string | null;
  location: Point;
  phone: string | null;
  /** OpenStreetMap `emergency` tag: true/false when mapped, null when unknown. */
  emergency: boolean | null;
  /** `healthcare:speciality` includes cardiology. */
  cardiology: boolean;
};

const firstOf = (value: string | undefined) => value?.split(';')[0]?.trim() || null;

function shortAddress(place: NominatimPlace): string | null {
  const a = place.address ?? {};
  const street = [a.house_number, a.road].filter(Boolean).join(' ');
  const area = a.suburb ?? a.neighbourhood ?? a.city_district ?? a.quarter;
  const city = a.city ?? a.town ?? a.village ?? a.county;
  const parts = [...new Set([street, area, city].filter((part): part is string => !!part))];
  return parts.length > 0 ? parts.join(', ') : null;
}

function toHospital(place: NominatimPlace): OsmHospital | null {
  const lat = Number(place.lat);
  const lng = Number(place.lon);
  const name = place.name?.trim();
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (place.category !== 'amenity' || place.type !== 'hospital') return null;

  const tags = place.extratags ?? {};
  const emergency = tags.emergency === 'yes' ? true : tags.emergency === 'no' ? false : null;
  const specialities = (tags['healthcare:speciality'] ?? '').toLowerCase().split(';');

  return {
    id: `osm:${place.osm_type ?? 'node'}:${place.osm_id ?? `${lat},${lng}`}`,
    name,
    address: shortAddress(place),
    location: { lat, lng },
    phone: firstOf(tags.phone ?? tags['contact:phone']),
    emergency,
    cardiology: specialities.some((speciality) => speciality.trim() === 'cardiology'),
  };
}

/** Hospitals mapped in OpenStreetMap inside a square box around `center`. */
export async function hospitalsNear(center: Point, radiusKm: number): Promise<OsmHospital[]> {
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.cos((center.lat * Math.PI) / 180));
  const results = await search({
    amenity: 'hospital',
    viewbox: [center.lng - dLng, center.lat + dLat, center.lng + dLng, center.lat - dLat].join(','),
    bounded: '1',
    limit: '40',
    addressdetails: '1',
    extratags: '1',
  });
  return (results as NominatimPlace[])
    .map(toHospital)
    .filter((hospital): hospital is OsmHospital => hospital !== null);
}

/** Resolves a typed area ("Andheri West, Mumbai") to a point in India. */
export async function geocodeArea(area: string): Promise<(Point & { label: string }) | null> {
  const [place] = (await search({ q: area, countrycodes: 'in', limit: '1' })) as NominatimPlace[];
  const lat = Number(place?.lat);
  const lng = Number(place?.lon);
  if (!place || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const label = place.name?.trim() || place.display_name?.split(',')[0]?.trim() || area;
  return { lat, lng, label };
}
