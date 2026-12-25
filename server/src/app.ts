import cors from 'cors';
import express from 'express';
import { pinoHttp } from 'pino-http';

import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler, notFound } from './middleware/error-handler.js';
import { requestId } from './middleware/request-id.js';
import { actionsRouter } from './routes/actions.js';
import { assistantRouter } from './routes/assistant.js';
import { authRouter } from './routes/auth.js';
import { careRouter } from './routes/care.js';
import { checkInsRouter } from './routes/check-ins.js';
import { healthRouter } from './routes/health.js';
import { profileRouter } from './routes/profile.js';
import { remindersRouter } from './routes/reminders.js';
import { sosRouter } from './routes/sos.js';
import { voiceRouter } from './routes/voice.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.requestId,
      // Health probes are frequent and uninteresting.
      autoLogging: { ignore: (req) => req.url?.startsWith('/api/v1/health') ?? false },
      customLogLevel: (_req, res, err) =>
        err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
      // Log method and path only: query strings may carry location or other personal data.
      serializers: {
        req: (req: { id: string; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          path: req.url.split('?')[0],
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
    }),
  );
  app.use(cors({ origin: env.CORS_ORIGINS }));
  app.use(express.json({ limit: '100kb' }));

  const api = express.Router();
  api.use('/health', healthRouter);
  api.use('/auth', authRouter);
  api.use('/profile', profileRouter);
  api.use('/assistant', assistantRouter);
  api.use('/actions', actionsRouter);
  api.use('/reminders', remindersRouter);
  api.use('/voice', voiceRouter);
  api.use('/care', careRouter);
  api.use('/check-ins', checkInsRouter);
  api.use('/sos', sosRouter);
  app.use('/api/v1', api);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
