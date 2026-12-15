import { describe, expect, it } from 'vitest';
import { validateEnvironment } from './env.validation.js';

describe('validateEnvironment', () => {
  const validConfig = {
    NODE_ENV: 'development',
    PORT: '3000',
    DATABASE_HOST: 'localhost',
    DATABASE_PORT: '5432',
    DATABASE_NAME: 'igneris',
    DATABASE_USER: 'igneris',
    DATABASE_PASSWORD: 'test-password',
    JWT_ACCESS_SECRET: 'j'.repeat(32),
    VERIFICATION_CODE_HMAC_SECRET: 'a'.repeat(32),
    SMTP_HOST: 'localhost',
    SMTP_PORT: '1025',
    SMTP_SECURE: 'false',
    SMTP_REQUIRE_TLS: 'false',
    SMTP_USER: '',
    SMTP_PASSWORD: '',
    SMTP_FROM: 'no-reply@igneris.local',
  };

  it('should validate a correct configuration without SMTP auth', () => {
    const result = validateEnvironment(validConfig);

    expect(result.PORT).toBe(3000);
    expect(result.DATABASE_PORT).toBe(5432);
    expect(result.DATABASE_NAME).toBe('igneris');
    expect(result.SMTP_HOST).toBe('localhost');
    expect(result.SMTP_PORT).toBe(1025);
    expect(result.SMTP_SECURE).toBe(false);
    expect(result.SMTP_REQUIRE_TLS).toBe(false);
    expect(result.SMTP_USER).toBeUndefined();
    expect(result.SMTP_PASSWORD).toBeUndefined();
  });

  it('should validate a configuration with SMTP authentication and TLS enabled', () => {
    const result = validateEnvironment({
      ...validConfig,
      SMTP_PORT: '587',
      SMTP_SECURE: 'false',
      SMTP_REQUIRE_TLS: 'true',
      SMTP_USER: 'smtp-user',
      SMTP_PASSWORD: 'smtp-password',
    });

    expect(result.SMTP_PORT).toBe(587);
    expect(result.SMTP_REQUIRE_TLS).toBe(true);
    expect(result.SMTP_USER).toBe('smtp-user');
    expect(result.SMTP_PASSWORD).toBe('smtp-password');
  });

  it('should use default application, database, and SMTP ports', () => {
    const result = validateEnvironment({
      ...validConfig,
      PORT: undefined,
      DATABASE_PORT: undefined,
      SMTP_PORT: undefined,
      SMTP_SECURE: undefined,
      SMTP_REQUIRE_TLS: undefined,
    });

    expect(result.PORT).toBe(3000);
    expect(result.DATABASE_PORT).toBe(5432);
    expect(result.SMTP_PORT).toBe(1025);
    expect(result.SMTP_SECURE).toBe(false);
    expect(result.SMTP_REQUIRE_TLS).toBe(false);
  });

  it('should reject an invalid application port', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig,
        PORT: 'invalid',
      }),
    ).toThrow('PORT');
  });

  it('should reject an invalid database port', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig,
        DATABASE_PORT: '70000',
      }),
    ).toThrow('DATABASE_PORT');
  });

  it('should reject a missing database password', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig,
        DATABASE_PASSWORD: undefined,
      }),
    ).toThrow('DATABASE_PASSWORD');
  });

  it('should reject an empty database host', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig,
        DATABASE_HOST: '',
      }),
    ).toThrow('DATABASE_HOST');
  });

  it('should reject an invalid environment', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig,
        NODE_ENV: 'invalid',
      }),
    ).toThrow('NODE_ENV');
  });

  it('should reject JWT secret shorter than 32 bytes or identical to HMAC secret without exposing secret value', () => {
    const shortSecret = 'short-jwt-secret-12345';

    expect(() =>
      validateEnvironment({
        ...validConfig,
        JWT_ACCESS_SECRET: shortSecret,
      }),
    ).toThrow('JWT_ACCESS_SECRET');

    try {
      validateEnvironment({
        ...validConfig,
        JWT_ACCESS_SECRET: shortSecret,
      });
    } catch (error) {
      expect((error as Error).message).not.toContain(shortSecret);
    }

    expect(() =>
      validateEnvironment({
        ...validConfig,
        JWT_ACCESS_SECRET: validConfig.VERIFICATION_CODE_HMAC_SECRET,
      }),
    ).toThrow('JWT_ACCESS_SECRET');
  });

  it('should reject HMAC secret shorter than 32 bytes without exposing secret value', () => {
    const shortSecret = 'too-short-secret-12345';

    expect(() =>
      validateEnvironment({
        ...validConfig,
        VERIFICATION_CODE_HMAC_SECRET: shortSecret,
      }),
    ).toThrow('VERIFICATION_CODE_HMAC_SECRET');

    try {
      validateEnvironment({
        ...validConfig,
        VERIFICATION_CODE_HMAC_SECRET: shortSecret,
      });
    } catch (error) {
      expect((error as Error).message).not.toContain(shortSecret);
    }
  });

  it('should reject incomplete SMTP auth credentials and invalid SMTP_FROM', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig,
        SMTP_USER: 'smtp-user',
        SMTP_PASSWORD: '',
      }),
    ).toThrow('SMTP_PASSWORD');

    expect(() =>
      validateEnvironment({
        ...validConfig,
        SMTP_USER: '',
        SMTP_PASSWORD: 'smtp-password',
      }),
    ).toThrow('SMTP_USER');

    expect(() =>
      validateEnvironment({
        ...validConfig,
        SMTP_FROM: 'invalid-sender',
      }),
    ).toThrow('SMTP_FROM');
  });
});
