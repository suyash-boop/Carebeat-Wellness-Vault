import { Router } from 'express';
import { z } from 'zod';

import { parseInput } from '../lib/validation.js';
import { getAuth, requireAuth } from '../middleware/require-auth.js';
import { openIncident, recordAttempt } from '../services/sos-service.js';

const OpenIncidentSchema = z.strictObject({
  idempotencyKey: z.uuid(),
  trigger: z.enum(['get_help', 'assistant']),
});

const AttemptSchema = z.discriminatedUnion('channel', [
  z.strictObject({
    channel: z.literal('call_emergency'),
    outcome: z.enum(['dialer_opened', 'handed_off', 'unavailable']),
  }),
  z.strictObject({
    channel: z.literal('call_contact'),
    outcome: z.enum(['dialer_opened', 'handed_off', 'unavailable']),
    /** The app's id for the contact; never the phone number. */
    contactClientId: z.string().min(1).max(64),
  }),
  z.strictObject({
    channel: z.literal('whatsapp_contact'),
    /** Opening WhatsApp is not a sent message: the patient still has to press Send. */
    outcome: z.enum(['handed_off', 'unavailable']),
    contactClientId: z.string().min(1).max(64),
  }),
]);

export const sosRouter = Router();

sosRouter.use(requireAuth);

/** Records that Get Help was opened. Idempotent on `idempotencyKey`. */
sosRouter.post('/', async (req, res) => {
  const { userId } = getAuth(req);
  const receipt = await openIncident(userId, parseInput(OpenIncidentSchema, req.body));
  req.log.info({ incidentId: receipt.incidentId, mode: receipt.mode }, 'sos incident opened');
  res.status(201).json(receipt);
});

/** Records the phone's honest result for one dial or WhatsApp attempt. */
sosRouter.post('/:id/attempts', async (req, res) => {
  const { userId } = getAuth(req);
  const incidentId = parseInput(z.uuid(), req.params.id);
  const attempt = parseInput(AttemptSchema, req.body);
  const result = await recordAttempt(userId, incidentId, attempt);
  req.log.info({ incidentId, channel: attempt.channel, outcome: attempt.outcome }, 'sos attempt');
  res.status(201).json(result);
});
