import { ConfigService } from '@nestjs/config';
import { VerificationCodePurpose } from '@igneris/contracts';
import type { DataSource } from 'typeorm';
import { describe, expect, it } from 'vitest';
import { VerificationCodesService } from './verification-codes.service.js';

describe('VerificationCodesService (crypto and format)', () => {
  const configService = new ConfigService({
    VERIFICATION_CODE_HMAC_SECRET: 'test-hmac-secret-at-least-32-bytes-long!!',
  });
  const service = new VerificationCodesService({} as DataSource, configService);

  it('generates 6-digit numeric codes preserving leading zeros', () => {
    for (let i = 0; i < 50; i += 1) {
      const code = service.generateCode();
      expect(code).toMatch(/^\d{6}$/);
    }
  });

  it('binds HMAC-SHA256 hash to codeId, userId, purpose, and code and verifies in constant time', () => {
    const codeId = '11111111-1111-4111-8111-111111111111';
    const otherCodeId = '22222222-2222-4222-8222-222222222222';
    const userId = '33333333-3333-4333-8333-333333333333';
    const otherUserId = '44444444-4444-4444-8444-444444444444';
    const code = '004219';

    const hash = service.computeHash(
      codeId,
      userId,
      VerificationCodePurpose.EMAIL_VERIFICATION,
      code,
    );

    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(code);
    expect(service.verifyHash(hash, hash)).toBe(true);

    const diffCodeId = service.computeHash(
      otherCodeId,
      userId,
      VerificationCodePurpose.EMAIL_VERIFICATION,
      code,
    );
    const diffUserId = service.computeHash(
      codeId,
      otherUserId,
      VerificationCodePurpose.EMAIL_VERIFICATION,
      code,
    );
    const diffPurpose = service.computeHash(
      codeId,
      userId,
      VerificationCodePurpose.PASSWORD_RESET,
      code,
    );
    const diffCode = service.computeHash(
      codeId,
      userId,
      VerificationCodePurpose.EMAIL_VERIFICATION,
      '004218',
    );

    expect(service.verifyHash(hash, diffCodeId)).toBe(false);
    expect(service.verifyHash(hash, diffUserId)).toBe(false);
    expect(service.verifyHash(hash, diffPurpose)).toBe(false);
    expect(service.verifyHash(hash, diffCode)).toBe(false);
    expect(service.verifyHash(hash, '')).toBe(false);
  });
});
