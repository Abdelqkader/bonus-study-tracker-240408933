import mongoose from 'mongoose';
import config from './config.js';
import app from './app.js';

const RETRY_DELAY_MS = 3000;
const MAX_ATTEMPTS = 20;

// Retry the first connection: in Compose, MongoDB may still be starting.
async function connectWithRetry() {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 5000 });
      console.log('Connected to MongoDB');
      return;
    } catch (err) {
      console.error(`MongoDB connection attempt ${attempt}/${MAX_ATTEMPTS} failed: ${err.message}`);
      if (attempt === MAX_ATTEMPTS) throw err;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}

async function start() {
  await connectWithRetry();
  // Build the unique index on Course.code before accepting requests.
  await mongoose.syncIndexes();

  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(`API listening on http://0.0.0.0:${config.port} (${config.nodeEnv})`);
  });

  // Graceful stop for "docker compose stop/down" (SIGTERM) and Ctrl+C (SIGINT).
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  console.error('Server could not start:', err.message);
  process.exit(1);
});
