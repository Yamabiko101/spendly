import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

// Keeps the in-memory server (if we started one) so we can stop it later.
let memoryServer = null;

/**
 * Connects Mongoose to MongoDB.
 * - With a uri: connects to that real database.
 * - Without a uri: starts a temporary MongoDB in memory (nothing to install).
 * Returns true when the in-memory database is used.
 */
export async function connectDb(uri) {
  if (mongoose.connection.readyState === 1) return Boolean(memoryServer);

  let finalUri = uri;
  const useMemory = !uri;

  if (useMemory) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    finalUri = memoryServer.getUri('spendly');
  }

  await mongoose.connect(finalUri);
  // Create the indexes now (unique email, etc.) so they work from the first request.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  logger.debug(`MongoDB connected (${useMemory ? 'in memory' : 'MONGO_URI'})`);
  return useMemory;
}

export async function disconnectDb() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
