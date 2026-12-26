import type { DialResult } from '@/features/emergency/dialer';
import type { WhatsAppResult } from '@/features/emergency/whatsapp';
import { apiRequest } from '@/lib/api/client';

/** Mirrors server/src/routes/sos.ts. */
export type SosTrigger = 'get_help' | 'assistant';

export type AlertAttempt =
  | { channel: 'call_emergency'; outcome: DialResult }
  | { channel: 'call_contact'; outcome: DialResult; contactClientId: string }
  | { channel: 'whatsapp_contact'; outcome: WhatsAppResult; contactClientId: string };

export function openIncident(idempotencyKey: string, trigger: SosTrigger) {
  return apiRequest<{ incidentId: string }>('/sos', {
    method: 'POST',
    body: { idempotencyKey, trigger },
  });
}

export function recordAttempt(incidentId: string, attempt: AlertAttempt) {
  return apiRequest<{ attemptId: string }>(`/sos/${incidentId}/attempts`, {
    method: 'POST',
    body: attempt,
  });
}
