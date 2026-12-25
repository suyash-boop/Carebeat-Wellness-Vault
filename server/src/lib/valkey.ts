import { Redis } from 'ioredis';

import { env } from '../config/env.js';
import { logger } from './logger.js';

/**
 * Shared Valkey connection for caching and rate limiting. BullMQ workers will
 * create their own connections (they require different retry settings).
 */
export const valkey = new Redis(env.VALKEY_URL, {
  // Fail fast instead of queueing commands forever while Valkey is down.
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});

// ioredis emits an error on every reconnect attempt; log the outage once, then its recovery.
let outageReported = false;

valkey.on('error', (error) => {
  if (outageReported) return;
  outageReported = true;
  logger.warn({ err: error }, 'valkey connection lost; retrying');
});

valkey.on('ready', () => {
  if (!outageReported) return;
  outageReported = false;
  logger.info('valkey connection restored');
});

export async function pingValkey(): Promise<void> {
  const reply = await valkey.ping();
  if (reply !== 'PONG') throw new Error(`Unexpected PING reply: ${reply}`);
}
