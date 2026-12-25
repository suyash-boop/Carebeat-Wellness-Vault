import { Router } from 'express';

import { pingDatabase } from '../lib/db.js';
import { withTimeout } from '../lib/timeout.js';
import { pingValkey } from '../lib/valkey.js';

const CHECK_TIMEOUT_MS = 2_000;

type CheckStatus = 'ok' | 'error';

async function runCheck(check: () => Promise<void>, label: string): Promise<CheckStatus> {
  try {
    await withTimeout(check(), CHECK_TIMEOUT_MS, label);
    return 'ok';
  } catch {
    return 'error';
  }
}

export const healthRouter = Router();

/** Liveness: the process is up. Never touches dependencies. */
healthRouter.get('/', (_req, res) => {
  res.json({ status: 'ok', uptimeSeconds: Math.round(process.uptime()) });
});

/** Readiness: dependencies are reachable. Returns 503 so load balancers stop routing. */
healthRouter.get('/ready', async (req, res) => {
  const [database, cache] = await Promise.all([
    runCheck(pingDatabase, 'database'),
    runCheck(pingValkey, 'cache'),
  ]);
  const ready = database === 'ok' && cache === 'ok';

  if (!ready) req.log.warn({ checks: { database, cache } }, 'readiness check failed');

  res.status(ready ? 200 : 503).json({
    status: ready ? 'ok' : 'unavailable',
    checks: { database, cache },
  });
});
