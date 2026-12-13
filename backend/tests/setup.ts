import { execSync } from 'child_process';
import path from 'path';
import { prisma } from '../src/db/prisma';

beforeAll(() => {
  execSync('npx prisma db push --force-reset --skip-generate', {
    cwd: path.resolve(__dirname, '..'),
    env: process.env,
    stdio: 'pipe',
  });
});

beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
