import { Router } from 'express';
import { z } from 'zod';

import { TimeZoneSchema } from '../contracts/actions.js';
import { parseInput } from '../lib/validation.js';
import { getAuth, requireAuth } from '../middleware/require-auth.js';
import { askAssistant } from '../services/assistant-service.js';

const AskSchema = z.strictObject({
  language: z.enum(['en', 'hi']),
  /** The user's (possibly edited) transcript or typed message. Never stored or logged. */
  transcript: z.string().trim().min(1).max(1_000),
  /** Device time zone, used for any reminder the assistant proposes. */
  timezone: TimeZoneSchema.default('Asia/Kolkata'),
  /** Hospitals the patient last looked up, nearest first. Names and distances only. */
  nearbyHospitals: z
    .array(
      z.strictObject({
        name: z.string().trim().min(1).max(120),
        distanceKm: z.number().min(0).max(100),
        emergency: z.boolean().nullable(),
        cardiology: z.boolean(),
      }),
    )
    .max(5)
    .default([]),
});

export const assistantRouter = Router();

assistantRouter.use(requireAuth);

/**
 * Always 200 with a typed reply: `answer`, `action` (a proposal to confirm),
 * `emergency` (show SOS immediately) or `fallback` (model unavailable / no
 * profile). Emergency handling never depends on the model being reachable.
 */
assistantRouter.post('/', async (req, res) => {
  const { userId } = getAuth(req);
  const { language, transcript, timezone, nearbyHospitals } = parseInput(AskSchema, req.body);
  res.json(
    await askAssistant({ userId, language, message: transcript, timezone, nearbyHospitals }),
  );
});
