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

  // `--single-process` crashes Chromium on Windows (and under memory pressure
  // generally) the moment any non-trivial page loads, producing a cascade of
  // "ConnectionClosedError: Connection closed" on every subsequent channel in
  // the cycle. Keep it off. The other flags are safe defaults for containers.
  browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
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

/**
 * Scrape every visible message with id > minId from the public channel preview,
 * up to `maxMessages`. Scrolls up (which loads older posts on t.me/s/) until
 * either the oldest visible message crosses the minId boundary or the page
 * refuses to load more. Previous behaviour capped at ~10 scrolls and `limit`
 * messages, so any gap longer than ~100 messages silently lost the middle.
 *
 * Hard ceiling: t.me/s/<channel> only exposes a bounded public history
 * (usually a few hundred posts), so for large backfills a real Telegram API
 * session (TELEGRAM_SESSION env) is required.
 */
export async function getChannelMessagesByScraping(
  channelId: string,
  minId: number = 0,
  maxMessages: number = 500,
): Promise<
  Array<{
    id: number;
    date: number;
    message: string;
    media: unknown;
    raw: unknown;
  }>
> {
  const username = channelId.replace(/^@/, '');
  if (/^\d+$/.test(username) || username.startsWith('-')) {
    console.warn(
      `[Scraper] Cannot scrape numeric channel ID: ${channelId}. Use @username format.`,
    );
    return [];
  }

  const url = `https://t.me/s/${username}`;
  // Retry once on a fresh browser if newPage fails — catches the case where
  // a previous channel's crash left the browser in a zombie state.
  let br: Browser;
  let page;
  try {
    br = await getBrowser();
    page = await br.newPage();
  } catch (err) {
    console.warn(`[Scraper] newPage failed (${(err as Error).message}); relaunching browser`);
    await closeBrowser().catch(() => {});
    br = await getBrowser();
    page = await br.newPage();
  }

  try {
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    );

    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

    const MAX_SCROLLS = 60;
    let previousCount = -1;
    for (let i = 0; i < MAX_SCROLLS; i++) {
      const { oldestVisibleId, count } = await page.evaluate(() => {
        const wraps = document.querySelectorAll('.tgme_widget_message_wrap');
        if (wraps.length === 0) return { oldestVisibleId: 0, count: 0 };
        // DOM order: oldest at top (wraps[0]), newest at bottom
        const first = wraps[0].querySelector('.tgme_widget_message');
        const dp = first?.getAttribute('data-post') || '';
        const id = parseInt(dp.split('/')[1] || '0', 10);
        return { oldestVisibleId: id, count: wraps.length };
      });

      // Stop if we've bridged the gap, hit the cap, or no more messages load
      if (oldestVisibleId > 0 && oldestVisibleId <= minId) break;
      if (count >= maxMessages) break;
      if (count === previousCount) break; // nothing new loaded on last scroll
      previousCount = count;

      await page.evaluate(() => window.scrollTo(0, 0));
      await new Promise((r) => setTimeout(r, 1500));
    }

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
      .slice(0, maxMessages)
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
