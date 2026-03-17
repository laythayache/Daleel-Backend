import { Router } from 'express';
import { prisma } from '../../db.js';
import { PaginationQuery, paginated } from '../../types/index.js';

export const adminRawTelegramRoutes = Router();

// GET /api/admin/raw-telegram
adminRawTelegramRoutes.get('/', async (req, res, next) => {
  try {
    const { page, pageSize } = PaginationQuery.parse(req.query);

    const [items, total] = await Promise.all([
      prisma.telegramRaw.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.telegramRaw.count(),
    ]);

    res.json(paginated(items, total, page, pageSize));
  } catch (err) { next(err); }
});

// GET /api/admin/raw-telegram/:id
adminRawTelegramRoutes.get('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const item = await prisma.telegramRaw.findUnique({
      where: { id },
      include: { item: true },
    });

    if (!item) {
      res.status(404).json({ success: false, error: 'Not found' });
      return;
    }

    res.json({ success: true, data: item });
  } catch (err) { next(err); }
});
