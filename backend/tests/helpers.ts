import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../src/db/prisma';
import { env } from '../src/config/env';
import { UserRole } from '../src/types/auth';

export async function createTestUser(overrides?: {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
}) {
  const email = (overrides?.email ?? `user-${Date.now()}-${Math.random()}@example.com`).toLowerCase();
  const password = overrides?.password ?? 'Password123!';
  const hashedPassword = await bcrypt.hash(password, 4);
  const role: UserRole = overrides?.role ?? 'USER';

  const user = await prisma.user.create({
    data: {
      name: overrides?.name ?? (role === 'ADMIN' ? 'Admin User' : 'Regular User'),
      email,
      password: hashedPassword,
      role,
    },
  });

  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: '1h' }
  );

  return { user, token };
}

export function futureDate(daysFromNow: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString();
}

export function pastDate(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString();
}
