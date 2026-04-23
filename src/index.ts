import { config } from './config.js';
import { app } from './server.js';
import { startWorker } from './ingestion/worker.js';
import { closeBrowser } from './ingestion/scraper.js';

// Never let an unhandled rejection / exception kill the process. The worker
// loop isolates per-channel failures, but stray errors from gramjs / Puppeteer
// / Prisma can surface as unhandled and would otherwise crash us — defeating
// "ingestion never stops". Supervisor (PM2) will still restart on a true
// crash, but we prefer to stay up.
process.on('unhandledRejection', (reason) => {
  console.error('[Daleel] Unhandled rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[Daleel] Uncaught exception:', err);
});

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
