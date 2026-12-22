import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { assertEnv, env } from './config/env.js';
import { startRecurringJob } from './jobs/recurringJob.js';
import { User } from './models/index.js';
import { seedDemoData } from './seed/seed.js';
import { logger } from './utils/logger.js';

// Entry point: check settings, connect to the database, start the job, listen.
async function start() {
  assertEnv();
  const usingMemoryDb = await connectDb(env.mongoUri);

  if (usingMemoryDb) {
    // The in-memory database starts empty every time, so fill it with demo data.
    const summary = await seedDemoData();
    logger.info(`Using in-memory MongoDB. Demo data: ${summary}`);
  } else if (env.autoSeedDemo && (await User.countDocuments()) === 0) {
    // First boot against an empty real database: create the demo account once.
    const summary = await seedDemoData();
    logger.info(`Empty database detected. Seeded demo data: ${summary}`);
  }

  const stopJob = startRecurringJob(env.recurringJobMinutes);
  const app = createApp({
    clientOrigin: env.clientOrigin,
    logRequests: env.logRequests,
    serveClient: env.isProduction,
  });
  const server = app.listen(env.port, () => {
    logger.info(`API ready at http://localhost:${env.port}/api`);
  });

  // Close everything cleanly on Ctrl+C.
  const shutdown = async (signal) => {
    logger.info(`${signal} received, shutting down`);
    stopJob();
    server.close();
    await disconnectDb();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  logger.error('Server failed to start', err);
  process.exit(1);
});
