import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './errors/error-handler';
import { createReadRateLimit, createTranslateRateLimit } from './middlewares/rate-limit';
import { requestLogger } from './middlewares/request-logger';
import { docsRouter } from './routes/docs';
import { languagesRouter } from './routes/languages';
import { translateRouter } from './routes/translate';
import { usageRouter } from './routes/usage';

export function createApp() {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY_CIDRS.length > 0 ? env.TRUST_PROXY_CIDRS : false);

  app.use(requestLogger);

  app.use(
    cors({
      origin: env.WEB_ORIGINS,
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type'],
      exposedHeaders: ['Retry-After', 'RateLimit', 'RateLimit-Policy', 'X-Request-ID'],
      maxAge: 600,
    }),
  );

  app.use(
    '/translate',
    createTranslateRateLimit(),
    express.json({
      limit: env.MAX_REQUEST_BODY_BYTES,
    }),
    translateRouter,
  );

  app.use('/languages', createReadRateLimit(), languagesRouter);
  app.use('/usage', createReadRateLimit(), usageRouter);

  if (env.API_DOCS_ENABLED) {
    app.use(docsRouter);
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
