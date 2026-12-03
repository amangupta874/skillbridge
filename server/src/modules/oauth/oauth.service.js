import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma.js';
import { createSession } from '../auth/auth.service.js';

export class OAuthServiceError extends Error {
  constructor(code) {
    super(code);
    this.name = 'OAuthServiceError';
    this.code = code;
  }
}

function toCurrentUser(user) {
  return { id: user.id, email: user.email, fullName: user.fullName };
}

export async function loginWithOAuthProfile({ provider, providerAccountId, name, email }) {
  if (typeof email !== 'string' || !email.trim()) throw new OAuthServiceError('no_verified_email');
  const normalEmail = email.trim().toLowerCase();

  return prisma.$transaction(async (tx) => {
    const account = await tx.oAuthAccount.findUnique({
      where: { provider_providerAccountId: { provider, providerAccountId } },
      include: { user: true },
    });

    let user = account?.user;
    if (!user) {
      user = await tx.user.findFirst({
        where: { email: { equals: normalEmail, mode: 'insensitive' } },
      });
    }

    if (!user) {
      const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
      user = await tx.user.create({
        data: { fullName: name, email: normalEmail, passwordHash },
      });
    }

    if (!account) {
      await tx.oAuthAccount.create({ data: { provider, providerAccountId, userId: user.id } });
    }

    const rawToken = await createSession(user.id, tx);
    return { user: toCurrentUser(user), rawToken };
  });
}
