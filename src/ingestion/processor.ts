/**
 * Transforms a raw Telegram message into a draft Item (N).
 */
export interface RawMessageInput {
  messageText: string;
  mediaUrls: string[];
  channelName: string;
  channelId: string;
  messageId: number;
  messageDate: Date;
  politicalOrientation: string;
}

export interface ProcessedItem {
  title: string;
  summary: string;
  body: string;
  imageUrl: string | null;
  sourceUrl: string;
  sourceName: string;
  politicalOrientation: string;
  category: string;
  tags: string[];
  status: string;
  language: string;
  fetchedAt: Date;
  publishedAt: Date;
}

export function processRawMessage(input: RawMessageInput): ProcessedItem {
  const { messageText, mediaUrls, channelName, channelId, messageId, messageDate } = input;

  // Extract title: first line, truncated to 200 chars
  const lines = messageText.split('\n').filter((l) => l.trim());
  const title = (lines[0] || 'Untitled').slice(0, 200);

  // Body is the full text
  const body = messageText || '';

  // Summary: first 300 chars of body
  const summary = body.slice(0, 300);

  // Primary image URL
  const imageUrl = mediaUrls.length > 0 ? mediaUrls[0] : null;

  // Source URL: link to original Telegram post
  const cleanChannelId = channelId.replace(/^-100/, '').replace(/^@/, '');
  const sourceUrl = `https://t.me/${cleanChannelId}/${messageId}`;

  // Detect language via Arabic Unicode range
  const language = detectLanguage(messageText);

  return {
    title,
    summary,
    body,
    imageUrl,
    sourceUrl,
    sourceName: channelName,
    politicalOrientation: input.politicalOrientation,
    category: '',
    tags: [],
    status: 'published',
    language,
    fetchedAt: messageDate,
    publishedAt: new Date(),
  };
}

function detectLanguage(text: string): string {
  if (!text) return 'en';

  // Count Arabic characters
  const arabicRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
  const arabicMatches = text.match(arabicRegex);
  const arabicCount = arabicMatches?.length ?? 0;

  // Count French-specific characters
  const frenchRegex = /[àâäéèêëïîôùûüÿçœæ]/gi;
  const frenchMatches = text.match(frenchRegex);
  const frenchCount = frenchMatches?.length ?? 0;

  const totalChars = text.replace(/\s/g, '').length;
  if (totalChars === 0) return 'en';

  if (arabicCount / totalChars > 0.3) return 'ar';
  if (frenchCount / totalChars > 0.02) return 'fr';
  return 'en';
}
