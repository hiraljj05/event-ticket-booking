import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';

const DAY = 24 * 60 * 60 * 1000;

/** A date `days` from now at the given local hour. */
function inDays(days: number, hour = 19) {
  const date = new Date(Date.now() + days * DAY);
  date.setHours(hour, 0, 0, 0);
  return date;
}

const sampleEvents = [
  { code: 'ROCK-NIGHT', name: 'Rock Night Live', venue: 'City Arena', category: 'concert', dateTime: inDays(7), price: 1500, seatsAvailable: 120 },
  { code: 'JAZZ-EVE', name: 'Jazz Under the Stars', venue: 'Blue Hall', category: 'concert', dateTime: inDays(12), price: 899.5, seatsAvailable: 80 },
  { code: 'DEV-SUMMIT', name: 'DevSummit 2027', venue: 'Convention Centre', category: 'conference', dateTime: inDays(21, 9), price: 3500, seatsAvailable: 300 },
  { code: 'CITY-CUP', name: 'City Cup Final', venue: 'National Stadium', category: 'sports', dateTime: inDays(30, 16), price: 500, seatsAvailable: 2000 },
  { code: 'HAMLET', name: 'Hamlet', venue: 'Grand Theatre', category: 'theatre', dateTime: inDays(5), price: 700, seatsAvailable: 8 },
  { code: 'OPEN-MIC', name: 'Open Mic Night', venue: 'Corner Cafe', category: 'concert', dateTime: inDays(3), price: 0, seatsAvailable: 40 },
  { code: 'COMEDY-SO', name: 'Sold Out Comedy Show', venue: 'Laugh Lounge', category: 'theatre', dateTime: inDays(9), price: 1200, seatsAvailable: 0 },
];

async function main() {
  const email = process.env.ADMIN_EMAIL ?? 'admin@example.com';
  const password = process.env.ADMIN_PASSWORD ?? 'Admin12345';

  await prisma.user.upsert({
    where: { email },
    update: { role: 'admin' },
    create: { name: 'Admin', email, passwordHash: await bcrypt.hash(password, 10), role: 'admin' },
  });
  console.log(`Admin ready: ${email}`);

  // Upsert by code with an empty update, so re-running never resets seats or edits.
  for (const event of sampleEvents) {
    await prisma.event.upsert({ where: { code: event.code }, update: {}, create: event });
  }
  console.log(`${sampleEvents.length} sample events ready`);
}

main().finally(() => prisma.$disconnect());