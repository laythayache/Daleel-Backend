import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL || 'admin@daleel.com';
  const password = process.env.ADMIN_PASSWORD || 'changeme123';

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin user already exists: ${email}`);
  } else {
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.create({
      data: { email, passwordHash, role: 'admin' },
    });
    console.log(`Created admin user: ${email}`);
  }

  // Seed Lebanese Telegram channels with political orientations
  // Verified against Telemetr.io / TGStat on 2026-03-18
  const channels = [
    // ── Verified active channels ──
    { telegramId: 'LebUpdate', name: 'Lebanese News and Updates', politicalOrientation: 'independent', description: 'English-language breaking news from Lebanon and MENA' },
    { telegramId: 'MTVLebanonNews', name: 'MTV Lebanon News', politicalOrientation: 'pro-March 14', description: 'MTV (Murr TV) — supports March 14 Alliance, ~1.9k subscribers' },
    { telegramId: 'nbnlive', name: 'NBN Live', politicalOrientation: 'pro-Amal', description: 'National Broadcasting Network — official channel of the Amal movement, ~2.6k subscribers' },
    { telegramId: 'almanarnews', name: 'Al-Manar TV', politicalOrientation: 'pro-Hezbollah', description: 'Media arm of Hezbollah — ~227k subscribers (restricted by Telegram)' },
    { telegramId: 'manarnewsen', name: 'Al-Manar TV English', politicalOrientation: 'pro-Hezbollah', description: 'Al-Manar English-language channel — ~3.1k subscribers' },
    { telegramId: 'aljadeednewstv', name: 'Al Jadeed / New TV', politicalOrientation: 'independent', description: 'Breaking news from Al Jadeed — ~1.4k subscribers, ~14.8% engagement' },
    { telegramId: 'lebanonOnnews', name: 'LebanonOn News (OTV/FPM)', politicalOrientation: 'pro-FPM', description: 'LebanonOn — news portal of the Free Patriotic Movement (replaces OTV)' },
    // ── Unverified but worth trying ──
    { telegramId: 'LBCINews', name: 'LBCI News', politicalOrientation: 'centrist', description: 'Lebanese Broadcasting Corporation International — unverified handle' },
    { telegramId: 'sawtelchaablive', name: 'Sawt Al-Chaab Live', politicalOrientation: 'left-wing', description: 'Lebanese Communist Party radio — unverified handle' },
  ];

  // Deactivate channels with known-bad handles (Future TV shut down, old NBN, etc.)
  const deadChannels = ['FutureTVNews', 'NBNLebanon', 'OTVLebanon', 'RadioLibanLibre', 'SawtAlShaab', 'Tayyar_org', 'AlJadeedNews'];
  for (const deadId of deadChannels) {
    await prisma.channel.updateMany({
      where: { telegramId: deadId },
      data: { isActive: false },
    });
  }

  for (const ch of channels) {
    await prisma.channel.upsert({
      where: { telegramId: ch.telegramId },
      update: { name: ch.name, politicalOrientation: ch.politicalOrientation, description: ch.description },
      create: ch,
    });
    console.log(`Upserted channel: ${ch.name}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
