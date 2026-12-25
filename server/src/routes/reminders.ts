import { Router } from 'express';
import { z } from 'zod';

import { parseInput } from '../lib/validation.js';
import { getAuth, requireAuth } from '../middleware/require-auth.js';
import { deleteReminder, listReminders } from '../services/reminder-service.js';

export const remindersRouter = Router();

remindersRouter.use(requireAuth);

remindersRouter.get('/', async (req, res) => {
  const { userId } = getAuth(req);
  res.json({ reminders: await listReminders(userId) });
});

remindersRouter.delete('/:id', async (req, res) => {
  const { userId } = getAuth(req);
  await deleteReminder(userId, parseInput(z.uuid(), req.params.id));
  res.status(204).end();
});
