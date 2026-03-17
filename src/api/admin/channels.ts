import { Router } from 'express';
import { prisma } from '../../db.js';
import { CreateChannelBody, UpdateChannelBody, success } from '../../types/index.js';
import { triggerManualSync } from '../../ingestion/worker.js';

export const adminChannelsRoutes = Router();

// GET /api/admin/channels
adminChannelsRoutes.get('/', async (_req, res, next) => {
  try {
    const channels = await prisma.channel.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(success(channels));
  } catch (err) { next(err); }
});

// POST /api/admin/channels
adminChannelsRoutes.post('/', async (req, res, next) => {
  try {
    const data = CreateChannelBody.parse(req.body);
    const channel = await prisma.channel.create({ data });
    res.status(201).json(success(channel));
  } catch (err) { next(err); }
});

// PUT /api/admin/channels/:id
adminChannelsRoutes.put('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const data = UpdateChannelBody.parse(req.body);
    const channel = await prisma.channel.update({ where: { id }, data });
    res.json(success(channel));
  } catch (err) { next(err); }
});

// DELETE /api/admin/channels/:id
adminChannelsRoutes.delete('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.channel.delete({ where: { id } });
    res.json(success({ deleted: true }));
  } catch (err) { next(err); }
});

// POST /api/admin/channels/:id/sync — Trigger manual sync
adminChannelsRoutes.post('/:id/sync', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const channel = await prisma.channel.findUnique({ where: { id } });
    if (!channel) {
      res.status(404).json({ success: false, error: 'Channel not found' });
      return;
    }

    // Trigger sync in background
    triggerManualSync(channel.telegramId).catch((err) => {
      console.error(`[Sync] Manual sync failed for ${channel.telegramId}:`, err);
    });

    res.json(success({ message: `Sync triggered for ${channel.name}` }));
  } catch (err) { next(err); }
});
