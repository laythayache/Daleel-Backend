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

export async function getChannelMessages(
  channelId: string,
  limit: number = 100,
  minId: number = 0,
): Promise<Array<{
  id: number;
  date: number;
  message: string;
  media: unknown;
  raw: unknown;
}>> {
  const tg = await getTelegramClient();

  const messages = await tg.getMessages(channelId, {
    limit,
    minId,
  });

  return messages.map((msg) => ({
    id: msg.id,
    date: msg.date ?? Math.floor(Date.now() / 1000),
    message: msg.message ?? '',
    media: msg.media,
    raw: msg,
  }));
}

export async function disconnectTelegram() {
  if (client) {
    await client.disconnect();
    client = null;
    console.log('[Telegram] Client disconnected');
  }
}
