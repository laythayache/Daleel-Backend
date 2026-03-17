import { Router } from 'express';
import { prisma } from '../../db.js';
import { success } from '../../types/index.js';
import { z } from 'zod';

export const adminAnalyticsRoutes = Router();

const DaysQuery = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
});

// GET /api/admin/analytics/items-over-time
adminAnalyticsRoutes.get('/items-over-time', async (req, res, next) => {
  try {
    const { days } = DaysQuery.parse(req.query);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const results: Array<{ date: Date; count: bigint }> = await prisma.$queryRaw`
      SELECT date_trunc('day', created_at) as date, count(*)::bigint as count
      FROM items
      WHERE created_at >= ${since}
      GROUP BY date_trunc('day', created_at)
      ORDER BY date ASC
    `;

    const data = results.map((r) => ({
      date: r.date.toISOString().split('T')[0],
      count: Number(r.count),
    }));

    res.json(success(data));
  } catch (err) { next(err); }
});

// GET /api/admin/analytics/by-category
adminAnalyticsRoutes.get('/by-category', async (_req, res, next) => {
  try {
    const results = await prisma.item.groupBy({
      by: ['category'],
      _count: { category: true },
      orderBy: { _count: { category: 'desc' } },
    });

    const data = results.map((r) => ({
      category: r.category || 'Uncategorized',
      count: r._count.category,
    }));

    res.json(success(data));
  } catch (err) { next(err); }
});

// GET /api/admin/analytics/by-source
adminAnalyticsRoutes.get('/by-source', async (_req, res, next) => {
  try {
    const results = await prisma.item.groupBy({
      by: ['sourceName'],
      _count: { sourceName: true },
      orderBy: { _count: { sourceName: 'desc' } },
    });

    const data = results.map((r) => ({
      source: r.sourceName || 'Unknown',
      count: r._count.sourceName,
    }));

    res.json(success(data));
  } catch (err) { next(err); }
});

// GET /api/admin/analytics/sync-history
adminAnalyticsRoutes.get('/sync-history', async (req, res, next) => {
  try {
    const { days } = DaysQuery.parse(req.query);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const results: Array<{ date: Date; status: string; count: bigint }> = await prisma.$queryRaw`
      SELECT date_trunc('day', started_at) as date, status, count(*)::bigint as count
      FROM sync_jobs
      WHERE started_at >= ${since}
      GROUP BY date_trunc('day', started_at), status
      ORDER BY date ASC
    `;

    const data = results.map((r) => ({
      date: r.date.toISOString().split('T')[0],
      status: r.status,
      count: Number(r.count),
    }));

    res.json(success(data));
  } catch (err) { next(err); }
});
