import { Router } from 'express';

import { ProfileSchema } from '../contracts/profile.js';
import { parseInput } from '../lib/validation.js';
import { ApiError } from '../middleware/error-handler.js';
import { getAuth, requireAuth } from '../middleware/require-auth.js';
import { getProfile, saveProfile } from '../services/profile-service.js';

export const profileRouter = Router();

profileRouter.use(requireAuth);

profileRouter.get('/', async (req, res) => {
  const { userId } = getAuth(req);
  const profile = await getProfile(userId);
  if (!profile) {
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'No profile has been saved for this device yet.');
  }
  res.json(profile);
});

/** Full snapshot sync from the app (idempotent: sending the same body twice is a no-op). */
profileRouter.put('/', async (req, res) => {
  const { userId } = getAuth(req);
  const input = parseInput(ProfileSchema, req.body);
  const profile = await saveProfile(userId, input);
  req.log.info(
    { medicines: profile.medicines.length, contacts: profile.contacts.length },
    'profile saved',
  );
  res.json(profile);
});
