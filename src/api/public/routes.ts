import { Router } from 'express';
import { prisma } from '../../db.js';
import { PublicListQuery, PaginationQuery, paginated, success } from '../../types/index.js';

export const publicRoutes = Router();

// Strip internal fields from items before returning
function sanitizeItem(item: Record<string, unknown>) {
  const { telegramRawId, ...rest } = item;
  return rest;
}

// GET /api/n/latest — Latest published items
publicRoutes.get('/latest', async (req, res, next) => {
  try {
    const { page, pageSize } = PaginationQuery.parse(req.query);
    const where = { status: 'published' };
    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.item.count({ where }),
    ]);
    res.json(paginated(items.map(sanitizeItem), total, page, pageSize));
  } catch (err) { next(err); }
});

// GET /api/n/list — Filtered paginated list
publicRoutes.get('/list', async (req, res, next) => {
  try {
    const { page, pageSize, category, tag, language, q } = PublicListQuery.parse(req.query);

    const where: Record<string, unknown> = { status: 'published' };
    if (category) where.category = category;
    if (language) where.language = language;
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { body: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (tag) {
      where.tags = { array_contains: [tag] };
    }

    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.item.count({ where }),
    ]);
    res.json(paginated(items.map(sanitizeItem), total, page, pageSize));
  } catch (err) { next(err); }
});

// GET /api/n/categories — Categories with counts
publicRoutes.get('/categories', async (_req, res, next) => {
  try {
    const results = await prisma.item.groupBy({
      by: ['category'],
      where: { status: 'published', category: { not: '' } },
      _count: { category: true },
      orderBy: { _count: { category: 'desc' } },
    });
    const data = results.map((r) => ({ category: r.category, count: r._count.category }));
    res.json(success(data));
  } catch (err) { next(err); }
});

// GET /api/n/tags — Tags with counts
publicRoutes.get('/tags', async (_req, res, next) => {
  try {
    const items = await prisma.item.findMany({
      where: { status: 'published' },
      select: { tags: true },
    });

    const tagCounts: Record<string, number> = {};
    for (const item of items) {
      const tags = item.tags as string[];
      for (const tag of tags) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      }
    }

    const data = Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
    res.json(success(data));
  } catch (err) { next(err); }
});

// GET /api/n/:id — Single published item
publicRoutes.get('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ success: false, error: 'Invalid ID' });
      return;
    }

    const item = await prisma.item.findFirst({
      where: { id, status: 'published' },
    });

    if (!item) {
      res.status(404).json({ success: false, error: 'Item not found' });
      return;
    }

    res.json(success(sanitizeItem(item)));
  } catch (err) { next(err); }
});
