// The ONLY server file that reads process.env (seed.js may read MONGODB_URI).
// Reads the environment once, converts the values and exports one frozen object.

const REQUIRED = ['MONGODB_URI'];

const missing = REQUIRED.filter((name) => !process.env[name] || process.env[name].trim() === '');
if (missing.length > 0) {
  console.error(`Missing required environment variable(s): ${missing.join(', ')}`);
  console.error('Copy .env.example to .env (or set them in compose.yaml) and try again.');
  process.exit(1);
}

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`PORT must be an integer between 1 and 65535, got "${process.env.PORT}"`);
  process.exit(1);
}

const config = Object.freeze({
  mongodbUri: process.env.MONGODB_URI,
  port,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: (process.env.NODE_ENV ?? 'development') === 'production',
});

export default config;
