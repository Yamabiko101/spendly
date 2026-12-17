// Fills a REAL database (MONGO_URI in .env) with the demo data. It DELETES the existing data.
// With the in-memory database you do not need this: the server seeds itself on start.
import { connectDb, disconnectDb } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import '../src/models/index.js';
import { seedDemoData } from '../src/seed/seed.js';

if (!env.mongoUri) {
  console.error('MONGO_URI is empty. Set it in server/.env to seed a real database.');
  process.exit(1);
}

await connectDb(env.mongoUri);
console.log(await seedDemoData());
await disconnectDb();
