import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { requestLogger } from './middleware/requestLogger.js';
import { apiRoutes } from './routes/index.js';

const defaultClientDist = join(dirname(fileURLToPath(import.meta.url)), '../..', 'client', 'dist');

function parseOrigins(value) {
  if (!value) return undefined;
  const origins = value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return origins.length <= 1 ? origins[0] : origins;
}

/**
 * Builds the Express app (without starting it).
 * Tests import this function and send requests to it with supertest.
 * The ORDER of app.use() matters: Express runs them from top to bottom.
 */
export function createApp({
  clientOrigin,
  logRequests = false,
  authLimit,
  serveClient = false,
  clientDist = defaultClientDist,
} = {}) {
  const app = express();

  // Trust the first reverse proxy (Render, Fly, etc.) so req.ip works for rate limiting.
  app.set('trust proxy', 1);

  // 1. Request id + one log line per request.
  app.use(requestLogger({ enabled: logRequests }));

  // 2. Safe HTTP headers.
  app.use(helmet());

  // 3. Allow the React app (another port/domain = another "origin") to call this API.
  const origin = parseOrigins(clientOrigin);
  app.use(cors({ origin, exposedHeaders: ['X-Request-Id', 'Content-Disposition'] }));

  // 4. Turn a JSON body into a JS object in req.body (CSV imports can be big).
  app.use(express.json({ limit: '2mb' }));

  // 5. Routes.
  app.use('/api', apiRoutes({ authLimit }));
  app.use('/api', notFound);

  // 6. In single-service production deploys, serve the built React app from client/dist.
  const indexHtml = join(clientDist, 'index.html');
  if (serveClient && existsSync(indexHtml)) {
    app.use(express.static(clientDist));
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      res.sendFile(indexHtml);
    });
  }

  // 7. Nothing matched -> 404. Then every error -> one JSON shape.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
