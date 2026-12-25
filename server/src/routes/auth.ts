import { Router } from 'express';

import { db } from '../lib/db.js';
import { getAuth, requireAuth } from '../middleware/require-auth.js';
import { registerDevice } from '../services/auth-service.js';

export const authRouter = Router();

/**
 * Called silently by the app on first launch. No sign-up form: the returned
 * token is stored in the device's secure storage and sent as a bearer token.
 */
authRouter.post('/device', async (req, res) => {
  const { userId, token } = await registerDevice();
  req.log.info({ userId }, 'device registered');
  res.status(201).json({ userId, token });
});

/** Who am I, and has onboarding been synced yet? Useful for app start-up. */
authRouter.get('/me', requireAuth, async (req, res) => {
  const { userId } = getAuth(req);
  const profile = await db.patientProfile.findUnique({ where: { userId }, select: { id: true } });
  res.json({ userId, hasProfile: profile !== null });
});
