/**
 * Puppeteer-based Telegram channel scraper.
 * Scrapes public channel previews at https://t.me/s/<username>
 * Used as fallback when gramjs Telegram API credentials are not configured.
 */
import puppeteer, { Browser } from 'puppeteer';

let browser: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (browser?.connected) return browser;

  const executablePath = process.env.CHROMIUM_PATH || undefined;

  browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--single-process',
    ],
  });

  browser.on('disconnected', () => {
    browser = null;
  });

  console.log('[Scraper] Browser launched');
  return browser;
}

export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
    console.log('[Scraper] Browser closed');
  }
}

export async function getChannelMessagesByScraping(
  channelId: string,
  limit: number = 50,
  minId: number = 0,
): Promise<
  Array<{
    id: number;
    date: number;
    message: string;
    media: unknown;
    raw: unknown;
  }>
> {
  // Extract username — t.me/s/ needs the username, not numeric ID
  const username = channelId.replace(/^@/, '');
  if (/^\d+$/.test(username) || username.startsWith('-')) {
    console.warn(
      `[Scraper] Cannot scrape numeric channel ID: ${channelId}. Use @username format.`,
    );
    return [];
  }

  const url = `https://t.me/s/${username}`;
  const br = await getBrowser();
  const page = await br.newPage();

  try {
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    );

    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

    // Scroll up to load more messages only for initial backfill (minId === 0)
    // For ongoing syncs, new messages are already visible at the bottom
    if (minId === 0) {
      let previousCount = 0;
      for (let i = 0; i < 10; i++) {
        const currentCount = await page.evaluate(
          () => document.querySelectorAll('.tgme_widget_message_wrap').length,
        );
        if (currentCount >= limit || currentCount === previousCount) break;
        previousCount = currentCount;
        await page.evaluate(() => window.scrollTo(0, 0));
        await new Promise((r) => setTimeout(r, 1500));
      }
    }

    // Parse messages from the public preview page
    const messages = await page.evaluate(() => {
      const wraps = document.querySelectorAll('.tgme_widget_message_wrap');
      return Array.from(wraps).map((wrap) => {
        const msg = wrap.querySelector('.tgme_widget_message');
        const dataPost = msg?.getAttribute('data-post') || '';
        const messageId = parseInt(dataPost.split('/')[1] || '0', 10);

        const textEl = msg?.querySelector('.tgme_widget_message_text');
        const text = textEl?.textContent || '';

        const timeEl = msg?.querySelector('time');
        const datetime = timeEl?.getAttribute('datetime') || '';
        const timestamp = datetime
          ? Math.floor(new Date(datetime).getTime() / 1000)
          : Math.floor(Date.now() / 1000);

        // Extract image from photo wrap background-image
        const photoWrap = msg?.querySelector(
          '.tgme_widget_message_photo_wrap',
        );
        const bgStyle = photoWrap?.getAttribute('style') || '';
        const imageMatch = bgStyle.match(/url\(['"]?(.*?)['"]?\)/);
        const imageUrl = imageMatch?.[1] || null;

        return { messageId, text, timestamp, imageUrl, dataPost };
      });
    });

    return messages
      .filter((m) => m.messageId > minId && m.messageId > 0)
      .sort((a, b) => a.messageId - b.messageId)
      .slice(0, limit)
      .map((m) => ({
        id: m.messageId,
        date: m.timestamp,
        message: m.text,
        media: m.imageUrl ? { imageUrl: m.imageUrl } : null,
        raw: { scraped: true, dataPost: m.dataPost, imageUrl: m.imageUrl },
      }));
  } finally {
    await page.close();
  }
}
