import { useEffect, useRef, useState } from 'react';

import {
  openIncident,
  recordAttempt,
  type AlertAttempt,
  type SosTrigger,
} from '@/features/emergency/sos-api';
import { createUuid } from '@/lib/id';

/**
 * Logs this visit to Get Help and each dial result on the server. Strictly
 * best-effort and fire-and-forget: calling never waits for it, and failures
 * (offline, server down) are ignored.
 */
export function useSosIncident(trigger: SosTrigger) {
  // One key per screen visit; a repeated open (e.g. a dev double effect) maps to the same incident.
  const [idempotencyKey] = useState(createUuid);
  const incident = useRef<Promise<string | null> | null>(null);

  useEffect(() => {
    incident.current ??= openIncident(idempotencyKey, trigger)
      .then(({ incidentId }) => incidentId)
      .catch(() => null);
  }, [idempotencyKey, trigger]);

  return (attempt: AlertAttempt) => {
    void incident.current?.then((incidentId) => {
      if (incidentId) recordAttempt(incidentId, attempt).catch(() => undefined);
    });
  };
}
