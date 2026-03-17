/**
 * One-time script to generate a Telegram StringSession.
 * Run: npx tsx src/scripts/auth-telegram.ts
 *
 * It will prompt you for your phone number and verification code.
 * Once complete, it prints the session string to paste into your .env file.
 */
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';
import 'dotenv/config';
import * as readline from 'readline';

function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => { rl.close(); resolve(answer); });
  });
}

const apiId = parseInt(process.env.TELEGRAM_API_ID || '0', 10);
const apiHash = process.env.TELEGRAM_API_HASH || '';

if (!apiId || !apiHash) {
  console.error('Set TELEGRAM_API_ID and TELEGRAM_API_HASH in your .env file first');
  process.exit(1);
}

const session = new StringSession('');
const client = new TelegramClient(session, apiId, apiHash, {
  connectionRetries: 5,
});

async function main() {
  console.log('Connecting to Telegram...');
  await client.start({
    phoneNumber: async () => await prompt('Enter your phone number: '),
    password: async () => await prompt('Enter your 2FA password (if any): '),
    phoneCode: async () => await prompt('Enter the code you received: '),
    onError: (err: Error) => console.error('Auth error:', err),
  });

  console.log('\n=== Your session string ===');
  console.log(client.session.save());
  console.log('\nPaste this value into TELEGRAM_SESSION in your .env file');

  await client.disconnect();
}

main().catch(console.error);
