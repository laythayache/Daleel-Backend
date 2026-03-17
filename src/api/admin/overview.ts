import { Router } from 'express';
import { prisma } from '../../db.js';
import { success } from '../../types/index.js';

export const adminOverviewRoutes = Router();

// GET /api/admin/overview
adminOverviewRoutes.get('/', async (_req, res, next) => {
  try {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalItems,
      statusCounts,
      activeChannels,
      totalChannels,
      lastSync,
      itemsToday,
      itemsWeek,
      itemsMonth,
      recentErrors,
      pendingReview,
    ] = await Promise.all([
      prisma.item.count(),
      prisma.item.groupBy({ by: ['status'], _count: { status: true } }),
      prisma.channel.count({ where: { isActive: true } }),
      prisma.channel.count(),
      prisma.syncJob.findFirst({ orderBy: { startedAt: 'desc' }, where: { status: 'success' } }),
      prisma.item.count({ where: { createdAt: { gte: oneDayAgo } } }),
      prisma.item.count({ where: { createdAt: { gte: oneWeekAgo } } }),
      prisma.item.count({ where: { createdAt: { gte: oneMonthAgo } } }),
      prisma.syncJob.count({ where: { status: 'failed', startedAt: { gte: oneDayAgo } } }),
      prisma.item.count({ where: { status: 'review' } }),
    ]);

    const statusBreakdown: Record<string, number> = {};
    for (const s of statusCounts) {
      statusBreakdown[s.status] = s._count.status;
    }

    res.json(success({
      totalItems,
      statusBreakdown,
      channels: { active: activeChannels, total: totalChannels },
      lastSuccessfulSync: lastSync?.startedAt ?? null,
      itemsCreated: { today: itemsToday, week: itemsWeek, month: itemsMonth },
      recentErrors,
      pendingReview,
    }));
  } catch (err) { next(err); }
});
