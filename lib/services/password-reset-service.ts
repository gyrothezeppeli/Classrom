import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

import { prisma } from '@/lib/prisma';
import { sendPasswordResetCodeEmail } from '@/lib/email/smtp';

const CODE_LIFETIME_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;

/** Firma el código de recuperación con un secreto de servidor, nunca con el del cliente. */
function hashCode(userId: string, code: string): string {
  const secret = process.env.EMAIL_VERIFICATION_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error('EMAIL_VERIFICATION_SECRET o NEXTAUTH_SECRET debe configurarse');
  }

  return createHmac('sha256', secret).update(`${userId}:${code}`).digest('hex');
}

/**
 * Solicita y valida códigos de recuperación temporales. Al verificar uno correcto,
 * actualiza la contraseña con bcrypt y consume el código de forma atómica.
 */
export class PasswordResetService {
  constructor(private readonly prismaClient: PrismaClient = prisma) {}

  async sendCode(email: string): Promise<void> {
    const user = await this.prismaClient.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, email: true },
    });
    if (!user) return;

    const now = new Date();
    const existingCode = await this.prismaClient.passwordResetCode.findUnique({
      where: { userId: user.id },
    });
    if (
      existingCode?.sentAt &&
      now.getTime() - existingCode.sentAt.getTime() < RESEND_COOLDOWN_MS
    ) {
      return;
    }

    const code = randomInt(100_000, 1_000_000).toString();
    const codeHash = hashCode(user.id, code);
    const expiresAt = new Date(now.getTime() + CODE_LIFETIME_MS);

    await this.prismaClient.passwordResetCode.upsert({
      where: { userId: user.id },
      create: { userId: user.id, codeHash, attempts: 0, expiresAt },
      update: { codeHash, attempts: 0, expiresAt, sentAt: null },
    });

    await sendPasswordResetCodeEmail(user.email, code);

    await this.prismaClient.passwordResetCode.update({
      where: { userId: user.id },
      data: { sentAt: now },
    });
  }

  /** Cambia la contraseña solo si el código enviado es vigente y no excedió intentos. */
  async resetPassword(email: string, code: string, password: string): Promise<boolean> {
    const user = await this.prismaClient.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true },
    });
    if (!user) return false;

    const resetCode = await this.prismaClient.passwordResetCode.findUnique({
      where: { userId: user.id },
    });
    const now = new Date();
    if (
      !resetCode?.sentAt ||
      resetCode.expiresAt <= now ||
      resetCode.attempts >= MAX_CODE_ATTEMPTS
    ) {
      return false;
    }

    const attempt = await this.prismaClient.passwordResetCode.updateMany({
      where: {
        id: resetCode.id,
        codeHash: resetCode.codeHash,
        attempts: { lt: MAX_CODE_ATTEMPTS },
        expiresAt: { gt: now },
      },
      data: { attempts: { increment: 1 } },
    });
    if (attempt.count !== 1) return false;

    const expectedHash = Buffer.from(resetCode.codeHash, 'hex');
    const submittedHash = Buffer.from(hashCode(user.id, code), 'hex');
    if (!timingSafeEqual(expectedHash, submittedHash)) return false;

    const hashedPassword = await bcrypt.hash(password.trim(), 10);
    return this.prismaClient.$transaction(async (transaction) => {
      const consumed = await transaction.passwordResetCode.deleteMany({
        where: {
          id: resetCode.id,
          codeHash: resetCode.codeHash,
          expiresAt: { gt: now },
        },
      });
      if (consumed.count !== 1) return false;

      await transaction.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });
      return true;
    });
  }
}

export const passwordResetService = new PasswordResetService();
