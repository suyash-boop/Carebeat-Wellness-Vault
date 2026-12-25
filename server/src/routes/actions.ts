import { Router } from 'express';
import { z } from 'zod';

import { ConfirmActionSchema, PrepareActionSchema } from '../contracts/actions.js';
import { parseInput } from '../lib/validation.js';
import { getAuth, requireAuth } from '../middleware/require-auth.js';
import {
  cancelAction,
  confirmAction,
  prepareMedicineReminder,
} from '../services/action-service.js';

const ActionIdSchema = z.uuid();

export const actionsRouter = Router();

actionsRouter.use(requireAuth);

/** Validates and stores a proposed action. No side effect happens here. */
actionsRouter.post('/prepare', async (req, res) => {
  const { userId } = getAuth(req);
  const input = parseInput(PrepareActionSchema, req.body);
  const prepared = await prepareMedicineReminder(userId, input.arguments, input.language);
  req.log.info({ actionId: prepared.actionId, type: prepared.type }, 'action prepared');
  res.status(201).json(prepared);
});

/** Performs the action. Requires the one-use token returned by prepare. */
actionsRouter.post('/:id/confirm', async (req, res) => {
  const { userId } = getAuth(req);
  const actionId = parseInput(ActionIdSchema, req.params.id);
  const { confirmationToken } = parseInput(ConfirmActionSchema, req.body);
  const result = await confirmAction(userId, actionId, confirmationToken);
  req.log.info({ actionId, alreadyConfirmed: result.alreadyConfirmed }, 'action confirmed');
  res.json(result);
});

actionsRouter.post('/:id/cancel', async (req, res) => {
  const { userId } = getAuth(req);
  await cancelAction(userId, parseInput(ActionIdSchema, req.params.id));
  res.json({ status: 'cancelled' });
});
