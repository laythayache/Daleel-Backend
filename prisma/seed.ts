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
  const channels = [
    { telegramId: 'LebUpdate', name: 'Lebanese News and Updates', politicalOrientation: 'independent', description: 'English-language breaking news from Lebanon and MENA' },
    { telegramId: 'MTVLebanonNews', name: 'MTV Lebanon News', politicalOrientation: 'pro-March 14', description: 'MTV (Murr TV) — supports March 14 Alliance, anti-Syrian' },
    { telegramId: 'OTVLebanon', name: 'OTV News', politicalOrientation: 'pro-FPM', description: 'Orange TV — aligned with the Free Patriotic Movement' },
    { telegramId: 'NBNLebanon', name: 'NBN News', politicalOrientation: 'pro-Amal', description: 'National Broadcasting Network — official TV of the Amal movement' },
    { telegramId: 'almanarnews', name: 'Al-Manar TV', politicalOrientation: 'pro-Hezbollah', description: 'Media arm of Hezbollah — "Station of the Resistance"' },
    { telegramId: 'FutureTVNews', name: 'Future TV', politicalOrientation: 'pro-Future Movement', description: 'Future Movement / Hariri family — centre-right Sunni' },
    { telegramId: 'LBCINews', name: 'LBCI News', politicalOrientation: 'centrist', description: 'Lebanese Broadcasting Corporation International — commercially oriented, moderate' },
    { telegramId: 'AlJadeedNews', name: 'Al Jadeed / New TV', politicalOrientation: 'independent', description: 'Independent investigative journalism — critical of establishment' },
    { telegramId: 'RadioLibanLibre', name: 'Radio Liban Libre', politicalOrientation: 'pro-Lebanese Forces', description: 'Radio station owned by the Lebanese Forces party' },
    { telegramId: 'SawtAlShaab', name: 'Sawt Al-Shaab (Voice of the People)', politicalOrientation: 'left-wing', description: 'Radio station owned by the Lebanese Communist Party' },
    { telegramId: 'Tayyar_org', name: 'Tayyar.org (FPM)', politicalOrientation: 'pro-FPM', description: 'Online media arm of the Free Patriotic Movement' },
  ];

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
