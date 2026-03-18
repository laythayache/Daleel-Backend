import { prisma } from '../db.js';
import { config } from '../config.js';
import { getChannelMessages } from './telegram.js';
import { getChannelMessagesByScraping } from './scraper.js';
import { processRawMessage } from './processor.js';
import { enrichItem } from '../enrichment/index.js';
import { itemEvents } from '../events.js';

function useTelegramApi(): boolean {
  return !!(config.telegram.apiId && config.telegram.apiHash && config.telegram.session);
}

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

  await syncChannel(channel);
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
      await syncChannel(channel);
      // Short delay between channels to avoid rate limits
      await sleep(500);
    } catch (err) {
      console.error(`[Worker] Failed to sync channel ${channel.name}:`, err);
    }
  }

  console.log('[Worker] Sync cycle complete');
}

async function syncChannel(channel: { telegramId: string; name: string; politicalOrientation: string }) {
  const { telegramId: channelId, name: channelName, politicalOrientation } = channel;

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

    // Fetch messages — use gramjs API if configured, otherwise Puppeteer scraper
    const messages = useTelegramApi()
      ? await getChannelMessages(channelId, 100, minId)
      : await getChannelMessagesByScraping(channelId, 100, minId);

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
          politicalOrientation,
        });

        const item = await prisma.item.create({
          data: {
            ...processed,
            telegramRawId: raw.id,
          },
        });

        // Run enrichment pipeline (currently no-op)
        const enrichment = await enrichItem({
          id: item.id,
          title: item.title,
          body: item.body,
          language: item.language,
          sourceName: item.sourceName,
          politicalOrientation: item.politicalOrientation,
        });

        // Apply enrichment results if any were returned
        if (enrichment.category || enrichment.sentiment || enrichment.entities.length > 0 || enrichment.isWarning) {
          await prisma.item.update({
            where: { id: item.id },
            data: {
              ...(enrichment.category && { category: enrichment.category }),
              ...(enrichment.sentiment && { sentiment: enrichment.sentiment }),
              ...(enrichment.entities.length > 0 && { entities: enrichment.entities }),
              ...(enrichment.isWarning && { isWarning: true }),
            },
          });

          if (enrichment.isWarning && enrichment.warningAlert) {
            await prisma.warningAlert.create({
              data: {
                itemId: item.id,
                ...enrichment.warningAlert,
              },
            });
          }
        }

        // Emit for SSE clients
        itemEvents.emit('published', item);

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

  // Handle Puppeteer-scraped messages
  if (msg.scraped && msg.imageUrl) {
    urls.push(String(msg.imageUrl));
    return urls;
  }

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
