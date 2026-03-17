import { Router } from 'express';
import { prisma } from '../../db.js';
import {
  AdminItemsQuery, CreateItemBody, UpdateItemBody, BulkStatusBody,
  ItemStatus, paginated, success,
} from '../../types/index.js';

export const adminItemsRoutes = Router();

// GET /api/admin/items — List all items with filters
adminItemsRoutes.get('/', async (req, res, next) => {
  try {
    const { page, pageSize, status, category, language, q } = AdminItemsQuery.parse(req.query);

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (category) where.category = category;
    if (language) where.language = language;
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { body: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { telegramRaw: { select: { channelId: true, telegramMessageId: true } } },
      }),
      prisma.item.count({ where }),
    ]);

    res.json(paginated(items, total, page, pageSize));
  } catch (err) { next(err); }
});

// GET /api/admin/items/:id
adminItemsRoutes.get('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const item = await prisma.item.findUnique({
      where: { id },
      include: { telegramRaw: true },
    });

    if (!item) {
      res.status(404).json({ success: false, error: 'Item not found' });
      return;
    }

    res.json(success(item));
  } catch (err) { next(err); }
});

// POST /api/admin/items — Create item manually
adminItemsRoutes.post('/', async (req, res, next) => {
  try {
    const data = CreateItemBody.parse(req.body);
    const item = await prisma.item.create({ data });
    res.status(201).json(success(item));
  } catch (err) { next(err); }
});

// PUT /api/admin/items/:id — Update item
adminItemsRoutes.put('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const data = UpdateItemBody.parse(req.body);

    // If status changes to published, set publishedAt
    const updateData: Record<string, unknown> = { ...data };
    if (data.status === 'published') {
      const existing = await prisma.item.findUnique({ where: { id } });
      if (existing && existing.status !== 'published') {
        updateData.publishedAt = new Date();
      }
    }

    const item = await prisma.item.update({ where: { id }, data: updateData });
    res.json(success(item));
  } catch (err) { next(err); }
});

// DELETE /api/admin/items/:id
adminItemsRoutes.delete('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.item.delete({ where: { id } });
    res.json(success({ deleted: true }));
  } catch (err) { next(err); }
});

// PATCH /api/admin/items/:id/status — Quick status change
adminItemsRoutes.patch('/:id/status', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body as { status: string };
    ItemStatus.parse(status);

    const updateData: Record<string, unknown> = { status };
    if (status === 'published') {
      const existing = await prisma.item.findUnique({ where: { id } });
      if (existing && existing.status !== 'published') {
        updateData.publishedAt = new Date();
      }
    }

    const item = await prisma.item.update({ where: { id }, data: updateData });
    res.json(success(item));
  } catch (err) { next(err); }
});

// POST /api/admin/items/bulk-status — Bulk status update
adminItemsRoutes.post('/bulk-status', async (req, res, next) => {
  try {
    const { ids, status } = BulkStatusBody.parse(req.body);

    const updateData: Record<string, unknown> = { status };
    if (status === 'published') {
      updateData.publishedAt = new Date();
    }

    await prisma.item.updateMany({
      where: { id: { in: ids } },
      data: updateData,
    });

    res.json(success({ updated: ids.length }));
  } catch (err) { next(err); }
});
