import { pino } from 'pino';

import { env, isProduction } from '../config/env.js';

/**
 * Structured JSON logger.
 *
 * Redaction is defence in depth: code should not log sensitive values in the
 * first place, but any that slip through are censored here.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  base: { service: 'carebeat-api' },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      '*.password',
      '*.passwordHash',
      '*.token',
      '*.accessToken',
      '*.refreshToken',
      '*.phone',
      '*.phoneEncrypted',
      '*.transcript',
      '*.lat',
      '*.lng',
      '*.email',
    ],
    censor: '[redacted]',
  },
  ...(isProduction
    ? {}
    : { transport: { target: 'pino-pretty', options: { translateTime: 'SYS:HH:MM:ss.l' } } }),
});
