import { Router } from 'express';
import { z } from 'zod';

import { parseInput } from '../lib/validation.js';
import { requireAuth } from '../middleware/require-auth.js';
import { hospitalsNearArea, hospitalsNearPoint } from '../services/nearby-care-service.js';

/** Either the phone's position or a typed area (the fallback when location is denied). */
const NearbyQuery = z.union([
  z.strictObject({
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
  }),
  z.strictObject({ area: z.string().trim().min(2).max(120) }),
]);

export const careRouter = Router();

careRouter.use(requireAuth);

/**
 * Nearby hospitals, nearest first. Coordinates arrive in the query string,
 * which the request logger never records.
 */
careRouter.get('/nearby', async (req, res) => {
  const query = parseInput(NearbyQuery, req.query);
  res.json('area' in query ? await hospitalsNearArea(query.area) : await hospitalsNearPoint(query));
});
