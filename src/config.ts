import 'dotenv/config';

function required(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env var: ${key}`);
  return val;
}

function optional(key: string, fallback: string): string {
  return process.env[key] || fallback;
}

export const config = {
  port: parseInt(optional('PORT', '3000'), 10),
  nodeEnv: optional('NODE_ENV', 'development'),
  isDev: optional('NODE_ENV', 'development') === 'development',

  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),

  telegram: {
    apiId: parseInt(optional('TELEGRAM_API_ID', '0'), 10),
    apiHash: optional('TELEGRAM_API_HASH', ''),
    session: optional('TELEGRAM_SESSION', ''),
  },

  chromiumPath: optional('CHROMIUM_PATH', ''),

  corsOrigin: optional('CORS_ORIGIN', 'http://localhost:3001'),
  syncIntervalMs: parseInt(optional('SYNC_INTERVAL_MS', '300000'), 10),

  adminEmail: optional('ADMIN_EMAIL', 'admin@daleel.com'),
  adminPassword: optional('ADMIN_PASSWORD', 'changeme123'),

  rateLimit: {
    publicMax: parseInt(optional('RATE_LIMIT_MAX', '100'), 10),
    publicWindowMs: parseInt(optional('RATE_LIMIT_WINDOW_MS', '60000'), 10),
  },
};
