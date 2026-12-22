import { createApp } from '../server/src/app.js';
import { connectDb } from '../server/src/config/db.js';
import { assertEnv, env } from '../server/src/config/env.js';
import { User } from '../server/src/models/index.js';
import { seedDemoData } from '../server/src/seed/seed.js';
import { logger } from '../server/src/utils/logger.js';

const app = createApp({
  clientOrigin: env.clientOrigin,
  logRequests: env.logRequests,
});

// Reuse the database connection across warm Vercel serverless invocations.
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

export default async function handler(req, res) {
  try {
    await ensureReady();
    return app(req, res);
  } catch (err) {
    logger.error('Serverless handler error', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Server configuration or database connection failed' }));
    }
  }
}
