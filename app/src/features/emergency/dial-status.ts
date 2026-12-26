import type { DialResult } from '@/features/emergency/dialer';

/** Honest, user-facing message for each dial outcome. All take a `{{number}}` param. */
export const DIAL_STATUS_KEYS = {
  dialer_opened: 'sos.dialerOpened',
  handed_off: 'sos.dialerHandedOff',
  unavailable: 'sos.dialerUnavailable',
} as const satisfies Record<DialResult, string>;
