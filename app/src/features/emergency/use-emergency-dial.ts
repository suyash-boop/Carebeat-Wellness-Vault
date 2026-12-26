import { useCallback, useRef, useState } from 'react';

import { openDialer, type DialResult } from '@/features/emergency/dialer';

/**
 * Dials a number, exposing the honest result and ignoring repeated taps while
 * in flight. `onResult` receives each outcome (e.g. for the SOS incident log).
 */
export function useEmergencyDial(phoneNumber: string, onResult?: (result: DialResult) => void) {
  const [result, setResult] = useState<DialResult | null>(null);
  const [isDialing, setIsDialing] = useState(false);
  const inFlight = useRef(false);

  const dial = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setIsDialing(true);
    try {
      const outcome = await openDialer(phoneNumber);
      setResult(outcome);
      onResult?.(outcome);
    } finally {
      inFlight.current = false;
      setIsDialing(false);
    }
  }, [phoneNumber, onResult]);

  return { dial, result, isDialing };
}
