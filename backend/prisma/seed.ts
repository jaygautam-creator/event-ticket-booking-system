import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function daysFromNow(days: number, hour = 19): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function main() {
  console.log('Seeding database...');

  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const userPassword = await bcrypt.hash('User@123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@eventbook.com' },
    update: {},
    create: {
      name: 'System Admin',
      email: 'admin@eventbook.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@eventbook.com' },
    update: {},
    create: {
      name: 'Demo Attendee',
      email: 'user@eventbook.com',
      password: userPassword,
      role: 'USER',
    },
  });

  const sampleEvents = [
    {
      eventCode: 'CONC-2026-01',
      name: 'Neon Horizons Live Tour',
      venue: 'Madison Square Arena',
      category: 'concert',
      dateTime: daysFromNow(7, 20),
      ticketPrice: 89.0,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'AI & Cloud Engineering Summit',
      venue: 'Moscone Convention Center',
      category: 'conference',
      dateTime: daysFromNow(14, 9),
      ticketPrice: 249.0,
      seatsAvailable: 300,
    },
    {
      eventCode: 'SPRT-2026-03',
      name: 'Champions League Exhibition',
      venue: 'Metro Grand Stadium',
      category: 'sports',
      dateTime: daysFromNow(21, 18),
      ticketPrice: 135.0,
      seatsAvailable: 45,
    },
    {
      eventCode: 'THTR-2026-04',
      name: 'The Phantom Symphony Gala',
      venue: 'Royal Lyric Theatre',
      category: 'theatre',
      dateTime: daysFromNow(10, 19),
      ticketPrice: 110.0,
      seatsAvailable: 0, // Sold out showcase
    },
    {
      eventCode: 'CONC-2026-05',
      name: 'Midnight Acoustic Jazz Sessions',
      venue: 'Blue Note Pavilion',
      category: 'concert',
      dateTime: daysFromNow(4, 21),
      ticketPrice: 55.0,
      seatsAvailable: 18,
    },
    {
      eventCode: 'CONF-2026-06',
      name: 'Craftsmanship & TDD Symposium',
      venue: 'Innovation Hub Auditorium',
      category: 'conference',
      dateTime: daysFromNow(28, 10),
      ticketPrice: 149.0,
      seatsAvailable: 200,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seed complete! Accounts:');
  console.log('  Admin: admin@eventbook.com / Admin@123');
  console.log('  User:  user@eventbook.com  / User@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
