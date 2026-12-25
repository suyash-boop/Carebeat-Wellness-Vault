import { Router } from 'express';
import { z } from 'zod';

import { SaveCheckInSchema } from '../contracts/check-in.js';
import { parseInput } from '../lib/validation.js';
import { getAuth, requireAuth } from '../middleware/require-auth.js';
import { listCheckIns, MAX_CHECK_IN_DAYS, saveCheckIn } from '../services/check-in-service.js';

const ListQuery = z.strictObject({
  days: z.coerce.number().int().min(1).max(MAX_CHECK_IN_DAYS).default(14),
});

export const checkInsRouter = Router();

checkInsRouter.use(requireAuth);

/** Recent "How do you feel today?" answers, newest first. */
checkInsRouter.get('/', async (req, res) => {
  const { userId } = getAuth(req);
  const { days } = parseInput(ListQuery, req.query);
  res.json({ checkIns: await listCheckIns(userId, days) });
});

/** Saves today's answer; saving again the same day replaces it. Feelings are never logged. */
checkInsRouter.put('/', async (req, res) => {
  const { userId } = getAuth(req);
  res.json(await saveCheckIn(userId, parseInput(SaveCheckInSchema, req.body)));
});
