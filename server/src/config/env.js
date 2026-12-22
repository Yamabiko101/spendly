// All settings come from environment variables (see .env.example).
// We read them in ONE place, so the rest of the code never touches process.env directly.

const nodeEnv = process.env.NODE_ENV || 'development';

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 4000,
  // Empty string means "no real database": we start an in-memory MongoDB instead.
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  autoSeedDemo: process.env.AUTO_SEED_DEMO === 'true',
  recurringJobMinutes: Number(process.env.RECURRING_JOB_MINUTES ?? 60),
  logRequests: process.env.LOG_REQUESTS !== 'false',
};

/**
 * Stops the server early with a clear message when a required setting is missing.
 * Failing at start is much easier to debug than failing on the first login.
 */
export function assertEnv() {
  const missing = [];
  if (!env.jwtSecret) missing.push('JWT_SECRET');
  if (env.isProduction && !env.mongoUri) missing.push('MONGO_URI');

  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables: ${missing.join(', ')}. Copy server/.env.example to server/.env`,
    );
  }
}
