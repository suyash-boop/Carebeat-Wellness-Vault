import { useCallback, useEffect, useState } from 'react';

type Settled<T> = {
  /** Which request (key + attempt) this result belongs to. */
  requestId: string | null;
  data: T | undefined;
  error: unknown;
};

/**
 * Minimal data loader: refetches when `key` changes, ignores stale responses,
 * keeps the previous data visible while the next request loads, and exposes
 * `reload` for retry buttons. `key: null` skips loading.
 */
export function useApiQuery<T>(key: string | null, fetcher: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled<T>>({
    requestId: null,
    data: undefined,
    error: undefined,
  });
  const requestId = key === null ? null : `${key}#${attempt}`;

  useEffect(() => {
    if (requestId === null) return;
    let active = true;
    fetcher().then(
      (data) => {
        if (active) setSettled({ requestId, data, error: undefined });
      },
      (error: unknown) => {
        if (active) setSettled((current) => ({ requestId, data: current.data, error }));
      },
    );
    return () => {
      active = false;
    };
    // `fetcher` is recreated every render; `requestId` identifies what to load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const isCurrent = settled.requestId === requestId;

  return {
    data: settled.data,
    error: isCurrent ? settled.error : undefined,
    loading: requestId !== null && !isCurrent,
    reload,
  };
}
