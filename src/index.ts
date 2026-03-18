import { config } from './config.js';
import { app } from './server.js';
import { startWorker } from './ingestion/worker.js';
import { closeBrowser } from './ingestion/scraper.js';

const server = app.listen(config.port, () => {
  console.log(`[Daleel] Server running on port ${config.port}`);
  console.log(`[Daleel] Environment: ${config.nodeEnv}`);
  console.log(`[Daleel] Public API: http://localhost:${config.port}/api/n`);
  console.log(`[Daleel] Admin API: http://localhost:${config.port}/api/admin`);
  console.log(`[Daleel] Dashboard: http://localhost:${config.port}/dashboard`);
});

// Always start the ingestion worker — uses gramjs if configured, Puppeteer scraper otherwise
if (config.telegram.apiId && config.telegram.apiHash && config.telegram.session) {
  console.log('[Daleel] Telegram API configured — using gramjs client');
} else {
  console.log('[Daleel] Telegram API not configured — using Puppeteer scraper fallback');
}
startWorker();

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('[Daleel] Shutting down...');
  closeBrowser().catch(() => {});
  server.close(() => process.exit(0));
});

process.on('SIGTERM', () => {
  console.log('[Daleel] Shutting down...');
  closeBrowser().catch(() => {});
  server.close(() => process.exit(0));
});
