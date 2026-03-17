import { prisma } from '../db.js';
import { config } from '../config.js';
import { getChannelMessages } from './telegram.js';
import { processRawMessage } from './processor.js';

let intervalId: ReturnType<typeof setInterval> | null = null;

export function startWorker() {
  console.log(`[Worker] Starting ingestion worker (interval: ${config.syncIntervalMs}ms)`);

  // Run immediately on start
  runSyncCycle().catch((err) => console.error('[Worker] Initial sync failed:', err));

  // Then run on interval
  intervalId = setInterval(() => {
    runSyncCycle().catch((err) => console.error('[Worker] Sync cycle failed:', err));
  }, config.syncIntervalMs);
}

export function stopWorker() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    console.log('[Worker] Stopped');
  }
}

export async function triggerManualSync(channelTelegramId: string) {
  const channel = await prisma.channel.findUnique({
    where: { telegramId: channelTelegramId },
  });
  if (!channel) throw new Error(`Channel not found: ${channelTelegramId}`);
  if (!channel.isActive) throw new Error(`Channel is inactive: ${channelTelegramId}`);

  await syncChannel(channel.telegramId, channel.name);
}

async function runSyncCycle() {
  const channels = await prisma.channel.findMany({ where: { isActive: true } });

  if (channels.length === 0) {
    console.log('[Worker] No active channels to sync');
    return;
  }

  console.log(`[Worker] Syncing ${channels.length} channel(s)...`);

  for (const channel of channels) {
    try {
      await syncChannel(channel.telegramId, channel.name);
      // Delay between channels to avoid rate limits
      await sleep(2000);
    } catch (err) {
      console.error(`[Worker] Failed to sync channel ${channel.name}:`, err);
    }
  }

  console.log('[Worker] Sync cycle complete');
}

async function syncChannel(channelId: string, channelName: string) {
  // Create sync job record
  const syncJob = await prisma.syncJob.create({
    data: { channelId, status: 'running' },
  });

  try {
    // Find the latest message ID we already have for this channel
    const latestRaw = await prisma.telegramRaw.findFirst({
      where: { channelId },
      orderBy: { telegramMessageId: 'desc' },
      select: { telegramMessageId: true },
    });
    const minId = latestRaw?.telegramMessageId ?? 0;

    // Fetch messages from Telegram
    const messages = await getChannelMessages(channelId, 100, minId);

    let itemsFetched = messages.length;
    let itemsCreated = 0;
    let duplicatesSkipped = 0;

    for (const msg of messages) {
      // Extract media URLs from raw message
      const mediaUrls = extractMediaUrls(msg.raw);

      // Upsert into telegram_raw (skip if duplicate)
      try {
        const raw = await prisma.telegramRaw.create({
          data: {
            telegramMessageId: msg.id,
            channelId,
            payload: msg.raw as object,
            mediaUrls: mediaUrls,
            messageDate: new Date(msg.date * 1000),
          },
        });

        // Process raw into item
        const processed = processRawMessage({
          messageText: msg.message,
          mediaUrls,
          channelName,
          channelId,
          messageId: msg.id,
          messageDate: new Date(msg.date * 1000),
        });

        await prisma.item.create({
          data: {
            ...processed,
            telegramRawId: raw.id,
          },
        });

        itemsCreated++;
      } catch (err) {
        // Unique constraint violation = duplicate
        if ((err as { code?: string }).code === 'P2002') {
          duplicatesSkipped++;
        } else {
          throw err;
        }
      }
    }

    // Mark raw records as processed
    await prisma.telegramRaw.updateMany({
      where: { channelId, processedAt: null },
      data: { processedAt: new Date() },
    });

    // Update sync job
    await prisma.syncJob.update({
      where: { id: syncJob.id },
      data: {
        status: 'success',
        endedAt: new Date(),
        itemsFetched,
        itemsCreated,
        duplicatesSkipped,
      },
    });

    // Update channel last sync time
    await prisma.channel.update({
      where: { telegramId: channelId },
      data: { lastSyncedAt: new Date() },
    });

    console.log(
      `[Worker] Synced ${channelName}: ${itemsFetched} fetched, ${itemsCreated} created, ${duplicatesSkipped} skipped`
    );
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    await prisma.syncJob.update({
      where: { id: syncJob.id },
      data: {
        status: 'failed',
        endedAt: new Date(),
        errorMessage,
      },
    });
    throw err;
  }
}

function extractMediaUrls(raw: unknown): string[] {
  const urls: string[] = [];
  if (!raw || typeof raw !== 'object') return urls;

  const msg = raw as Record<string, unknown>;

  // gramjs media object may contain photo, document, etc.
  if (msg.photo && typeof msg.photo === 'object') {
    // Photo messages - we'll use the Telegram CDN URL if available
    urls.push(`telegram://photo/${(msg as Record<string, unknown>).id}`);
  }

  if (msg.document && typeof msg.document === 'object') {
    const doc = msg.document as Record<string, unknown>;
    if (doc.mimeType && String(doc.mimeType).startsWith('image/')) {
      urls.push(`telegram://document/${(msg as Record<string, unknown>).id}`);
    }
  }

  // Check for web page preview
  if (msg.webPreview && typeof msg.webPreview === 'object') {
    const web = msg.webPreview as Record<string, unknown>;
    if (web.url) urls.push(String(web.url));
  }

  return urls;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
