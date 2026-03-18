import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requireAuth } from './middleware/auth.js';
import { publicApiLimiter, authLimiter } from './middleware/rateLimit.js';
import { publicRoutes } from './api/public/routes.js';
import { adminAuthRoutes } from './api/admin/auth.js';
import { adminItemsRoutes } from './api/admin/items.js';
import { adminChannelsRoutes } from './api/admin/channels.js';
import { adminSyncJobsRoutes } from './api/admin/syncJobs.js';
import { adminOverviewRoutes } from './api/admin/overview.js';
import { adminAnalyticsRoutes } from './api/admin/analytics.js';
import { adminRawTelegramRoutes } from './api/admin/rawTelegram.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const app = express();

// Trust proxy (Railway, Render, etc. run behind a reverse proxy)
app.set('trust proxy', 1);

// Body parsing
app.use(express.json());

// CORS — allow Vercel site + same-origin for admin
app.use(cors({
  origin: [config.corsOrigin, 'http://localhost:5173'],
  credentials: true,
}));

// Public API — rate-limited, no auth
app.use('/api/n', publicApiLimiter, publicRoutes);

// Admin auth — rate-limited
app.use('/api/admin/auth', authLimiter, adminAuthRoutes);

// Admin API — JWT-protected
app.use('/api/admin/items', requireAuth, adminItemsRoutes);
app.use('/api/admin/channels', requireAuth, adminChannelsRoutes);
app.use('/api/admin/sync-jobs', requireAuth, adminSyncJobsRoutes);
app.use('/api/admin/overview', requireAuth, adminOverviewRoutes);
app.use('/api/admin/analytics', requireAuth, adminAnalyticsRoutes);
app.use('/api/admin/raw-telegram', requireAuth, adminRawTelegramRoutes);

// Serve admin dashboard static files in production
const adminDistPath = path.resolve(__dirname, '..', 'admin', 'dist');
app.use('/dashboard', express.static(adminDistPath));
app.get('/dashboard/*', (_req, res) => {
  res.sendFile(path.join(adminDistPath, 'index.html'));
});

// Health check
app.get('/health', (_req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler (must be last)
app.use(errorHandler);
