import { API_BASE_URL } from '@/lib/api/config';
import { clearDeviceToken, getDeviceToken, setDeviceToken } from '@/lib/api/device-token';

const DEFAULT_TIMEOUT_MS = 10_000;

/** Every failure the client can produce, normalised to the API's error shape. */
export class ApiRequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly retryable: boolean,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  /** JSON-serialised, except `FormData`, which is sent as multipart (e.g. audio uploads). */
  body?: unknown;
  timeoutMs?: number;
};

type ApiErrorBody = { code?: string; message?: string; retryable?: boolean; requestId?: string };

async function send<T>(path: string, options: RequestOptions, token?: string): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiRequestError('API_NOT_CONFIGURED', 'No server is configured.', 0, false);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  // fetch sets the multipart Content-Type (with its boundary) for FormData itself.
  const isForm = options.body instanceof FormData;
  const isJson = options.body !== undefined && !isForm;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(isJson && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: isForm ? (options.body as FormData) : isJson ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'AbortError';
    throw new ApiRequestError(
      timedOut ? 'TIMEOUT' : 'NETWORK_ERROR',
      timedOut ? 'The server took too long to respond.' : 'Could not reach the server.',
      0,
      true,
    );
  } finally {
    clearTimeout(timer);
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const body = (payload ?? {}) as ApiErrorBody;
    throw new ApiRequestError(
      body.code ?? 'HTTP_ERROR',
      body.message ?? `Request failed with status ${response.status}.`,
      response.status,
      body.retryable ?? response.status >= 500,
      body.requestId,
    );
  }
  return payload as T;
}

let registration: Promise<string> | null = null;

/** Returns this install's token, registering silently (once) if needed. */
async function ensureDeviceToken(): Promise<string> {
  const stored = getDeviceToken();
  if (stored) return stored;

  registration ??= send<{ token: string }>('/auth/device', { method: 'POST' })
    .then(({ token }) => {
      setDeviceToken(token);
      return token;
    })
    .finally(() => {
      registration = null;
    });
  return registration;
}

const reRegisteredListeners = new Set<() => void>();

/**
 * Runs `listener` whenever this install had to register again as a new user
 * (a different server, or its database was reset), so data that lives on the
 * server, like the profile, can be sent again. Returns an unsubscribe function.
 */
export function onDeviceReRegistered(listener: () => void): () => void {
  reRegisteredListeners.add(listener);
  return () => reRegisteredListeners.delete(listener);
}

/**
 * Authenticated request. If the server no longer recognises the token (e.g.
 * the database was reset), the install re-registers once and retries.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = await ensureDeviceToken();
  try {
    return await send<T>(path, options, token);
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.status !== 401) throw error;
    await clearDeviceToken();
    const token = await ensureDeviceToken();
    reRegisteredListeners.forEach((listener) => listener());
    return send<T>(path, options, token);
  }
}
