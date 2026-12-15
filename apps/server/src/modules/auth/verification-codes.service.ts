import {
  createHmac,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserStatus, VerificationCodePurpose } from '@igneris/contracts';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { VerificationCode } from './entities/verification-code.entity.js';

export const VERIFICATION_CODE_LENGTH = 6;
export const VERIFICATION_CODE_TTL_MINUTES = 10;
export const VERIFICATION_CODE_TTL_MS =
  VERIFICATION_CODE_TTL_MINUTES * 60 * 1000;
export const VERIFICATION_CODE_MAX_ATTEMPTS = 5;
export const VERIFICATION_CODE_COOLDOWN_MS = 60 * 1000;
export const VERIFICATION_CODE_MAX_PER_HOUR = 5;
export const VERIFICATION_CODE_WINDOW_MS = 60 * 60 * 1000;

export type IssueVerificationCodeResult =
  | {
      status: 'issued';
      codeId: string;
      code: string;
      expiresInMinutes: number;
    }
  | { status: 'not_found' }
  | { status: 'not_eligible' }
  | { status: 'cooldown' }
  | { status: 'hourly_limit' };

export type VerifyCodeTransactionResult =
  'verified' | 'invalid' | 'expired' | 'attempts_exceeded';

@Injectable()
export class VerificationCodesService {
  private readonly hmacSecret: Buffer;

  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {
    const secret = this.configService.getOrThrow<string>(
      'VERIFICATION_CODE_HMAC_SECRET',
    );
    this.hmacSecret = Buffer.from(secret, 'utf8');
  }

  generateCode(): string {
    return randomInt(0, 10 ** VERIFICATION_CODE_LENGTH)
      .toString()
      .padStart(VERIFICATION_CODE_LENGTH, '0');
  }

  computeHash(
    codeId: string,
    userId: string,
    purpose: VerificationCodePurpose,
    code: string,
  ): string {
    const payload = `v1:${codeId}:${userId}:${purpose}:${code}`;

    return createHmac('sha256', this.hmacSecret)
      .update(payload, 'utf8')
      .digest('hex');
  }

  verifyHash(expectedHex: string, candidateHex: string): boolean {
    const expected = Buffer.from(expectedHex, 'hex');
    const candidate = Buffer.from(candidateHex, 'hex');

    if (expected.length === 0 || expected.length !== candidate.length) {
      return false;
    }

    return timingSafeEqual(expected, candidate);
  }

  async issueCode(
    userId: string,
    purpose: VerificationCodePurpose,
    now?: Date,
  ): Promise<IssueVerificationCodeResult> {
    return this.dataSource.transaction(async (manager) => {
      const user = await manager
        .getRepository(User)
        .createQueryBuilder('user')
        .setLock('pessimistic_write')
        .where('user.id = :userId', { userId })
        .getOne();

      if (!user) {
        return { status: 'not_found' };
      }

      if (
        purpose === VerificationCodePurpose.EMAIL_VERIFICATION &&
        (user.status !== UserStatus.PENDING || user.emailVerifiedAt !== null)
      ) {
        return { status: 'not_eligible' };
      }

      if (
        purpose === VerificationCodePurpose.PASSWORD_RESET &&
        user.status !== UserStatus.ACTIVE &&
        user.status !== UserStatus.PENDING
      ) {
        return { status: 'not_eligible' };
      }

      const currentTime = now ?? new Date();
      const windowStart = new Date(
        currentTime.getTime() - VERIFICATION_CODE_WINDOW_MS,
      );
      const codeRepository = manager.getRepository(VerificationCode);

      const recentCodes = await codeRepository
        .createQueryBuilder('code')
        .where('code.userId = :userId', { userId })
        .andWhere('code.purpose = :purpose', { purpose })
        .andWhere('code.createdAt >= :windowStart', { windowStart })
        .orderBy('code.createdAt', 'DESC')
        .getMany();

      if (recentCodes.length >= VERIFICATION_CODE_MAX_PER_HOUR) {
        return { status: 'hourly_limit' };
      }

      const latestCode = recentCodes[0];
      if (
        latestCode &&
        currentTime.getTime() - latestCode.createdAt.getTime() <
          VERIFICATION_CODE_COOLDOWN_MS
      ) {
        return { status: 'cooldown' };
      }

      await codeRepository
        .createQueryBuilder()
        .update(VerificationCode)
        .set({ usedAt: currentTime })
        .where('user_id = :userId', { userId })
        .andWhere('purpose = :purpose', { purpose })
        .andWhere('used_at IS NULL')
        .execute();

      const codeId = randomUUID();
      const code = this.generateCode();
      const codeHash = this.computeHash(codeId, userId, purpose, code);
      const expiresAt = new Date(
        currentTime.getTime() + VERIFICATION_CODE_TTL_MS,
      );

      await codeRepository.insert({
        id: codeId,
        userId,
        purpose,
        codeHash,
        createdAt: currentTime,
        expiresAt,
        usedAt: null,
        attempts: 0,
      });

      return {
        status: 'issued',
        codeId,
        code,
        expiresInMinutes: VERIFICATION_CODE_TTL_MINUTES,
      };
    });
  }

  async verifyCodeInTransaction(
    manager: EntityManager,
    userId: string,
    purpose: VerificationCodePurpose,
    candidateCode: string,
    now = new Date(),
  ): Promise<VerifyCodeTransactionResult> {
    const codeRepository = manager.getRepository(VerificationCode);

    const activeCode = await codeRepository
      .createQueryBuilder('code')
      .addSelect('code.codeHash')
      .where('code.userId = :userId', { userId })
      .andWhere('code.purpose = :purpose', { purpose })
      .andWhere('code.usedAt IS NULL')
      .getOne();

    if (!activeCode) {
      return 'invalid';
    }

    if (activeCode.expiresAt.getTime() <= now.getTime()) {
      return 'expired';
    }

    if (activeCode.attempts >= VERIFICATION_CODE_MAX_ATTEMPTS) {
      return 'attempts_exceeded';
    }

    const candidateHash = this.computeHash(
      activeCode.id,
      userId,
      purpose,
      candidateCode,
    );

    if (!this.verifyHash(activeCode.codeHash, candidateHash)) {
      const nextAttempts = activeCode.attempts + 1;
      const exhaustedAt =
        nextAttempts >= VERIFICATION_CODE_MAX_ATTEMPTS ? now : null;

      await codeRepository.update(
        { id: activeCode.id },
        { attempts: nextAttempts, usedAt: exhaustedAt },
      );

      return 'invalid';
    }

    await codeRepository.update({ id: activeCode.id }, { usedAt: now });

    return 'verified';
  }
}
