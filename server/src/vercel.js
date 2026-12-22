import express from 'express';
import { createApp } from './app.js';
import { connectDb } from './config/db.js';
import { assertEnv, env } from './config/env.js';
import { User } from './models/index.js';
import { seedDemoData } from './seed/seed.js';
import { logger } from './utils/logger.js';

let initPromise = null;

async function ensureReady() {
  if (!initPromise) {
    initPromise = (async () => {
      assertEnv();
      if (!env.mongoUri) {
        throw new Error('Missing environment variable: MONGO_URI');
      }

      await connectDb(env.mongoUri);

      if (process.env.AUTO_SEED_DEMO !== 'false' && (await User.countDocuments()) === 0) {
        const summary = await seedDemoData();
        logger.info(`Empty database detected. Seeded demo data: ${summary}`);
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

const app = express();

app.use(async (_req, res, next) => {
  try {
    await ensureReady();
    next();
  } catch (err) {
    logger.error('Server initialization error', err);
    res.status(500).json({ error: 'Server configuration or database connection failed' });
  }
});

app.use(
  createApp({
    clientOrigin: env.clientOrigin,
    logRequests: env.logRequests,
  }),
);

export default app;
