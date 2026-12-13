import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { prisma } from '../db/prisma';
import { env } from '../config/env';
import { ConflictError, UnauthorizedError } from '../errors/AppError';
import { JwtPayload, PublicUser, UserRole } from '../types/auth';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

const BCRYPT_ROUNDS = 10;

export interface AuthResponse {
  user: PublicUser;
  token: string;
}

export class AuthService {
  private signToken(payload: JwtPayload): string {
    const options: SignOptions = {
      expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign(payload, env.jwtSecret, options);
  }

  private toPublicUser(user: {
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: Date;
  }): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as UserRole,
      createdAt: user.createdAt,
    };
  }

  async register(input: RegisterInput): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_EXISTS');
    }

    const hashedPassword = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    const user = await prisma.user.create({
      data: {
        name: input.name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: 'USER',
      },
    });

    const publicUser = this.toPublicUser(user);
    const token = this.signToken({
      userId: publicUser.id,
      email: publicUser.email,
      role: publicUser.role,
    });

    return { user: publicUser, token };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const passwordValid = await bcrypt.compare(input.password, user.password);
    if (!passwordValid) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const publicUser = this.toPublicUser(user);
    const token = this.signToken({
      userId: publicUser.id,
      email: publicUser.email,
      role: publicUser.role,
    });

    return { user: publicUser, token };
  }

  async getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedError('User no longer exists');
    }
    return this.toPublicUser(user);
  }
}

export const authService = new AuthService();
