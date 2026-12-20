import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureSeedData } from './config/seed.js';

async function startServer() {
  try {
    await connectDB(env.mongoUri);
    await ensureSeedData();
    const app = createApp();
    app.listen(env.port, () => {
      console.log(`CivicSense API listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start CivicSense API:', err.message);
    process.exit(1);
  }
}

startServer();
