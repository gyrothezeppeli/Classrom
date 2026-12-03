import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';
import type { PrismaClient } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import {
  getAppBaseUrl,
  sendVerificationCodeEmail,
  sendVerificationEmail,
} from '@/lib/email/smtp';

const TOKEN_LIFETIME_MS = 24 * 60 * 60 * 1000;
const CODE_LIFETIME_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;

/** Firma el código con un secreto del servidor para no guardarlo en texto plano. */
function hashCode(userId: string, code: string): string {
  const secret = process.env.EMAIL_VERIFICATION_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error('EMAIL_VERIFICATION_SECRET o NEXTAUTH_SECRET debe configurarse');
  }

  return createHmac('sha256', secret).update(`${userId}:${code}`).digest('hex');
}

/**
 * Administra la verificación del correo con códigos de un solo uso: aplica
 * vencimiento e intentos máximos y activa el correo al consumir el código correcto.
 */
export class EmailVerificationService {
  constructor(private readonly prismaClient: PrismaClient = prisma) {}

  /** Genera y envía el enlace de verificación heredado por el flujo anterior. */
  async sendVerification(userId: string, email: string): Promise<void> {
    const now = new Date();
    const existingToken = await this.prismaClient.emailVerificationToken.findUnique({
      where: { userId },
    });

    if (
      existingToken?.sentAt &&
      now.getTime() - existingToken.sentAt.getTime() < RESEND_COOLDOWN_MS
    ) {
      return;
    }

    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(now.getTime() + TOKEN_LIFETIME_MS);

    await this.prismaClient.emailVerificationToken.upsert({
      where: { userId },
      create: { userId, tokenHash, codeHash: null, attempts: 0, expiresAt },
      update: { tokenHash, codeHash: null, attempts: 0, expiresAt, sentAt: null },
    });

    const verificationUrl = new URL('/api/auth/verify-email', getAppBaseUrl());
    verificationUrl.searchParams.set('token', token);
    await sendVerificationEmail(email, verificationUrl.toString());

    await this.prismaClient.emailVerificationToken.update({
      where: { userId },
      data: { sentAt: now },
    });
  }

  /** Emite el código de seis dígitos usado por el registro actual. */
  async sendVerificationCode(userId: string, email: string): Promise<void> {
    const now = new Date();
    const existingToken = await this.prismaClient.emailVerificationToken.findUnique({
      where: { userId },
    });

    if (
      existingToken?.codeHash &&
      existingToken?.sentAt &&
      now.getTime() - existingToken.sentAt.getTime() < RESEND_COOLDOWN_MS
    ) {
      return;
    }

    const code = randomInt(100_000, 1_000_000).toString();
    const codeHash = hashCode(userId, code);
    const expiresAt = new Date(now.getTime() + CODE_LIFETIME_MS);

    await this.prismaClient.emailVerificationToken.upsert({
      where: { userId },
      create: {
        userId,
        tokenHash: null,
        codeHash,
        attempts: 0,
        expiresAt,
      },
      update: { codeHash, attempts: 0, expiresAt, sentAt: null },
    });

    await sendVerificationCodeEmail(email, code);

    await this.prismaClient.emailVerificationToken.update({
      where: { userId },
      data: { sentAt: now },
    });
  }

  async verify(token: string): Promise<boolean> {
    if (!/^[a-f0-9]{64}$/i.test(token)) return false;

    const tokenHash = createHash('sha256').update(token).digest('hex');
    const verification = await this.prismaClient.emailVerificationToken.findUnique({
      where: { tokenHash },
    });
    if (!verification) return false;

    const now = new Date();
    if (verification.expiresAt <= now) {
      await this.prismaClient.emailVerificationToken.deleteMany({
        where: { id: verification.id },
      });
      return false;
    }

    return this.prismaClient.$transaction(async (transaction) => {
      const consumed = await transaction.emailVerificationToken.deleteMany({
        where: { id: verification.id, expiresAt: { gt: now } },
      });
      if (consumed.count !== 1) return false;

      await transaction.user.update({
        where: { id: verification.userId },
        data: { emailVerified: now },
      });
      return true;
    });
  }

  /** Valida y consume un código; solo así se activa emailVerified del usuario. */
  async verifyCode(email: string, code: string): Promise<boolean> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || !/^\d{6}$/.test(code)) {
      return false;
    }

    const user = await this.prismaClient.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (!user) return false;

    const verification = await this.prismaClient.emailVerificationToken.findUnique({
      where: { userId: user.id },
    });
    const now = new Date();
    if (
      !verification?.codeHash ||
      !verification.sentAt ||
      verification.expiresAt <= now ||
      verification.attempts >= MAX_CODE_ATTEMPTS
    ) {
      return false;
    }

    const attempt = await this.prismaClient.emailVerificationToken.updateMany({
      where: {
        id: verification.id,
        codeHash: verification.codeHash,
        attempts: { lt: MAX_CODE_ATTEMPTS },
        expiresAt: { gt: now },
      },
      data: { attempts: { increment: 1 } },
    });
    if (attempt.count !== 1) return false;

    const expectedHash = Buffer.from(verification.codeHash, 'hex');
    const submittedHash = Buffer.from(hashCode(user.id, code), 'hex');
    if (!timingSafeEqual(expectedHash, submittedHash)) return false;

    return this.prismaClient.$transaction(async (transaction) => {
      const consumed = await transaction.emailVerificationToken.deleteMany({
        where: {
          id: verification.id,
          codeHash: verification.codeHash,
          expiresAt: { gt: now },
        },
      });
      if (consumed.count !== 1) return false;

      await transaction.user.update({
        where: { id: user.id },
        data: { emailVerified: now },
      });
      return true;
    });
  }
}

export const emailVerificationService = new EmailVerificationService();
