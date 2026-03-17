import { Router } from 'express';
import { prisma } from '../../db.js';
import { PaginationQuery, paginated, success } from '../../types/index.js';
import { z } from 'zod';

export const adminSyncJobsRoutes = Router();

const SyncJobsQuery = PaginationQuery.extend({
  channelId: z.string().optional(),
  status: z.string().optional(),
});

// GET /api/admin/sync-jobs
adminSyncJobsRoutes.get('/', async (req, res, next) => {
  try {
    const { page, pageSize, channelId, status } = SyncJobsQuery.parse(req.query);

    const where: Record<string, unknown> = {};
    if (channelId) where.channelId = channelId;
    if (status) where.status = status;

    const [jobs, total] = await Promise.all([
      prisma.syncJob.findMany({
        where,
        orderBy: { startedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.syncJob.count({ where }),
    ]);

    res.json(paginated(jobs, total, page, pageSize));
  } catch (err) { next(err); }
});

// GET /api/admin/sync-jobs/:id
adminSyncJobsRoutes.get('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const job = await prisma.syncJob.findUnique({ where: { id } });
    if (!job) {
      res.status(404).json({ success: false, error: 'Sync job not found' });
      return;
    }
    res.json(success(job));
  } catch (err) { next(err); }
});
