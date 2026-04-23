import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';
import { config } from '../config.js';

let client: TelegramClient | null = null;

export async function getTelegramClient(): Promise<TelegramClient> {
  if (client?.connected) return client;

  const session = new StringSession(config.telegram.session);
  client = new TelegramClient(session, config.telegram.apiId, config.telegram.apiHash, {
    connectionRetries: 5,
  });

  await client.connect();
  console.log('[Telegram] Client connected');
  return client;
}

/**
 * Fetch every message in `channelId` with id > minId, up to `maxMessages`.
 * Pages backwards from newest using offsetId so gaps (e.g. after the worker
 * was down for days) are fully bridged instead of silently dropped — the old
 * single-call version returned only the newest `limit` messages, so anything
 * in the middle of a large gap was lost as minId advanced past it.
 */
export async function getChannelMessages(
  channelId: string,
  minId: number = 0,
  maxMessages: number = 2000,
): Promise<Array<{
  id: number;
  date: number;
  message: string;
  media: unknown;
  raw: unknown;
}>> {
  const tg = await getTelegramClient();
  const BATCH = 100;
  const out: Array<{ id: number; date: number; message: string; media: unknown; raw: unknown }> = [];
  let offsetId = 0; // 0 = start from newest

  while (out.length < maxMessages) {
    const remaining = maxMessages - out.length;
    const limit = Math.min(BATCH, remaining);
    const batch = await tg.getMessages(channelId, { limit, offsetId, minId });
    if (batch.length === 0) break;

    for (const msg of batch) {
      out.push({
        id: msg.id,
        date: msg.date ?? Math.floor(Date.now() / 1000),
        message: msg.message ?? '',
        media: msg.media,
        raw: msg,
      });
    }

    if (batch.length < limit) break; // exhausted
    offsetId = batch[batch.length - 1].id; // oldest in batch; next page is older than this
    if (offsetId <= minId + 1) break; // crossed the minId boundary
  }

  return out;
}

export async function disconnectTelegram() {
  if (client) {
    await client.disconnect();
    client = null;
    console.log('[Telegram] Client disconnected');
  }
}
