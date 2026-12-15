import {
  countUnicodeCharacters,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
} from '@igneris/shared';
import { describe, expect, it } from 'vitest';
import { ApiException } from '../../common/exceptions/api.exception.js';
import { PasswordService } from './password.service.js';

describe('PasswordService and auth validation helpers', () => {
  const passwordService = new PasswordService();

  describe('PasswordService', () => {
    it('hashes password with Argon2id (m=19456, t=2, p=1) and verifies it', async () => {
      const password = 'straż pożarna 2026! 🔥';
      const hash = await passwordService.hash(password);

      expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
      expect(await passwordService.verify(hash, password)).toBe(true);
    });

    it('rejects wrong password, empty password, and malformed hash', async () => {
      const password = 'bezpieczne haslo testowe';
      const hash = await passwordService.hash(password);

      expect(await passwordService.verify(hash, 'inne haslo testowe!!')).toBe(
        false,
      );
      expect(await passwordService.verify(hash, '')).toBe(false);
      expect(await passwordService.verify('', password)).toBe(false);
      expect(await passwordService.verify('not-a-valid-hash', password)).toBe(
        false,
      );
    });

    it('produces different hashes for identical passwords using random salt', async () => {
      const password = 'identyczne haslo 12345';
      const firstHash = await passwordService.hash(password);
      const secondHash = await passwordService.hash(password);

      expect(firstHash).not.toBe(secondHash);
      expect(await passwordService.verify(firstHash, password)).toBe(true);
      expect(await passwordService.verify(secondHash, password)).toBe(true);
    });

    it('preserves leading, trailing, internal spaces and Unicode characters without trimming', async () => {
      const passwordWithSpaces = '  żółć gęślą jaźń 🔥  ';
      const hash = await passwordService.hash(passwordWithSpaces);

      expect(await passwordService.verify(hash, passwordWithSpaces)).toBe(true);
      expect(
        await passwordService.verify(hash, passwordWithSpaces.trim()),
      ).toBe(false);
    });

    it('enforces password length boundaries (14, 15, 128, 129 Unicode characters)', async () => {
      const len14Ascii = 'a'.repeat(14);
      const len15Ascii = 'a'.repeat(15);
      const len128Ascii = 'a'.repeat(128);
      const len129Ascii = 'a'.repeat(129);

      const len14Emoji = '🔥'.repeat(14);
      const len15Emoji = '🔥'.repeat(15);
      const len128Emoji = '🔥'.repeat(128);
      const len129Emoji = '🔥'.repeat(129);

      expect(countUnicodeCharacters(len14Emoji)).toBe(14);
      expect(countUnicodeCharacters(len15Emoji)).toBe(15);
      expect(countUnicodeCharacters(len128Emoji)).toBe(128);
      expect(countUnicodeCharacters(len129Emoji)).toBe(129);

      expect(isValidPassword(len14Ascii)).toBe(false);
      expect(isValidPassword(len15Ascii)).toBe(true);
      expect(isValidPassword(len128Ascii)).toBe(true);
      expect(isValidPassword(len129Ascii)).toBe(false);

      expect(isValidPassword(len14Emoji)).toBe(false);
      expect(isValidPassword(len15Emoji)).toBe(true);
      expect(isValidPassword(len128Emoji)).toBe(true);
      expect(isValidPassword(len129Emoji)).toBe(false);

      await expect(passwordService.hash(len14Ascii)).rejects.toBeInstanceOf(
        ApiException,
      );
      await expect(passwordService.hash(len14Emoji)).rejects.toBeInstanceOf(
        ApiException,
      );
      await expect(passwordService.hash(len129Ascii)).rejects.toBeInstanceOf(
        ApiException,
      );
      await expect(passwordService.hash(len129Emoji)).rejects.toBeInstanceOf(
        ApiException,
      );

      const hash15 = await passwordService.hash(len15Emoji);
      const hash128 = await passwordService.hash(len128Emoji);
      expect(await passwordService.verify(hash15, len15Emoji)).toBe(true);
      expect(await passwordService.verify(hash128, len128Emoji)).toBe(true);
    });
  });

  describe('email normalization and validation', () => {
    it('normalizes email using trim and lowercase', () => {
      expect(normalizeEmail('  Jan.Kowalski+OSP@Example.Test  ')).toBe(
        'jan.kowalski+osp@example.test',
      );
      expect(normalizeEmail('\tADMIN@OSP-TESTOWA.PL\n')).toBe(
        'admin@osp-testowa.pl',
      );
    });

    it('validates correct emails and rejects malformed values', () => {
      expect(isValidEmail('member@example.test')).toBe(true);
      expect(isValidEmail('  User.Name+1@Sub.Example.PL  ')).toBe(true);

      expect(isValidEmail('')).toBe(false);
      expect(isValidEmail('   ')).toBe(false);
      expect(isValidEmail('without-at.example.test')).toBe(false);
      expect(isValidEmail('user@localhost')).toBe(false);
      expect(isValidEmail('user name@example.test')).toBe(false);
      expect(isValidEmail('user@.example.test')).toBe(false);
      expect(isValidEmail('user@example..test')).toBe(false);
      expect(isValidEmail('.user@example.test')).toBe(false);
      expect(isValidEmail('user.@example.test')).toBe(false);
      expect(isValidEmail('us..er@example.test')).toBe(false);
      expect(isValidEmail('user@example.c')).toBe(false);
      expect(isValidEmail('user@example.123')).toBe(false);
      expect(isValidEmail(`${'a'.repeat(65)}@example.test`)).toBe(false);
    });
  });
});
