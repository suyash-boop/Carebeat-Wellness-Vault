import { API_BASE_URL } from '@/lib/api/config';

const TIMEOUT_MS = 5_000;

export type HealthResult =
  | { ok: true; latencyMs: number }
  | { ok: false; reason: 'not_configured' | 'unreachable' | 'timeout' | 'bad_status' };

/** Pings the API's liveness endpoint. No sign-in involved, nothing stored. */
export async function checkBackendHealth(): Promise<HealthResult> {
  if (!API_BASE_URL) return { ok: false, reason: 'not_configured' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const started = Date.now();
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const body = (await response.json().catch(() => null)) as { status?: string } | null;
    if (!response.ok || body?.status !== 'ok') return { ok: false, reason: 'bad_status' };
    return { ok: true, latencyMs: Date.now() - started };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'AbortError';
    return { ok: false, reason: timedOut ? 'timeout' : 'unreachable' };
  } finally {
    clearTimeout(timer);
  }
}
