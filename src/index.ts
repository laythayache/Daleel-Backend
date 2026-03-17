import { config } from './config.js';
import { app } from './server.js';
import { startWorker } from './ingestion/worker.js';

const server = app.listen(config.port, () => {
  console.log(`[Daleel] Server running on port ${config.port}`);
  console.log(`[Daleel] Environment: ${config.nodeEnv}`);
  console.log(`[Daleel] Public API: http://localhost:${config.port}/api/n`);
  console.log(`[Daleel] Admin API: http://localhost:${config.port}/api/admin`);
  console.log(`[Daleel] Dashboard: http://localhost:${config.port}/dashboard`);
});

// Start Telegram ingestion worker if configured
if (config.telegram.apiId && config.telegram.apiHash) {
  startWorker();
} else {
  console.log('[Daleel] Telegram not configured — ingestion worker disabled');
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('[Daleel] Shutting down...');
  server.close(() => process.exit(0));
});

process.on('SIGTERM', () => {
  console.log('[Daleel] Shutting down...');
  server.close(() => process.exit(0));
});
