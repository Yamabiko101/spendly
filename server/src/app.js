import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { requestLogger } from './middleware/requestLogger.js';
import { apiRoutes } from './routes/index.js';

/**
 * Builds the Express app (without starting it).
 * Tests import this function and send requests to it with supertest.
 * The ORDER of app.use() matters: Express runs them from top to bottom.
 */
export function createApp({ clientOrigin, logRequests = false, authLimit } = {}) {
  const app = express();

  // 1. Request id + one log line per request.
  app.use(requestLogger({ enabled: logRequests }));

  // 2. Safe HTTP headers.
  app.use(helmet());

  // 3. Allow the React app (another port = another "origin") to call this API.
  app.use(cors({ origin: clientOrigin, exposedHeaders: ['X-Request-Id', 'Content-Disposition'] }));

  // 4. Turn a JSON body into a JS object in req.body (CSV imports can be big).
  app.use(express.json({ limit: '2mb' }));

  // 5. Routes.
  app.use('/api', apiRoutes({ authLimit }));

  // 6. Nothing matched -> 404. Then every error -> one JSON shape.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
