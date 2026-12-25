import type { AlertChannel, AlertOutcome, SosTrigger } from '../generated/prisma/client.js';
import { db } from '../lib/db.js';
import { ApiError } from '../middleware/error-handler.js';

/**
 * Durable record of Get Help use. The app dials on the device; the server only records
 * what the phone reported, so nothing here can delay or block a call.
 */

export type IncidentReceipt = { incidentId: string; mode: 'test' | 'live'; createdAt: string };

export async function openIncident(
  userId: string,
  input: { idempotencyKey: string; trigger: SosTrigger },
): Promise<IncidentReceipt> {
  const profile = await db.patientProfile.findUnique({
    where: { userId },
    select: { isDemo: true },
  });
  // Upsert on the app's key: a retried request returns the same incident.
  const incident = await db.sosIncident.upsert({
    where: { userId_idempotencyKey: { userId, idempotencyKey: input.idempotencyKey } },
    create: {
      userId,
      idempotencyKey: input.idempotencyKey,
      trigger: input.trigger,
      mode: profile?.isDemo ? 'test' : 'live',
    },
    update: {},
    select: { id: true, mode: true, createdAt: true },
  });
  return {
    incidentId: incident.id,
    mode: incident.mode,
    createdAt: incident.createdAt.toISOString(),
  };
}

export async function recordAttempt(
  userId: string,
  incidentId: string,
  input: { channel: AlertChannel; outcome: AlertOutcome; contactClientId?: string },
): Promise<{ attemptId: string }> {
  const incident = await db.sosIncident.findFirst({
    where: { id: incidentId, userId },
    select: { id: true },
  });
  if (!incident) throw new ApiError(404, 'INCIDENT_NOT_FOUND', 'Incident not found.');

  // Contacts live on the phone first; one that has not synced yet is logged without a link.
  const contact = input.contactClientId
    ? await db.emergencyContact.findFirst({
        where: { clientId: input.contactClientId, profile: { userId } },
        select: { id: true },
      })
    : null;

  const attempt = await db.alertAttempt.create({
    data: {
      incidentId,
      channel: input.channel,
      outcome: input.outcome,
      contactId: contact?.id ?? null,
    },
    select: { id: true },
  });
  return { attemptId: attempt.id };
}
