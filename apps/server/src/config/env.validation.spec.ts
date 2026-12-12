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
  };

  it('should validate a correct configuration', () => {
    const result = validateEnvironment(validConfig);

    expect(result.PORT).toBe(3000);
    expect(result.DATABASE_PORT).toBe(5432);
    expect(result.DATABASE_NAME).toBe('igneris');
  });

  it('should use default application and database ports', () => {
    const result = validateEnvironment({
      ...validConfig,
      PORT: undefined,
      DATABASE_PORT: undefined,
    });

    expect(result.PORT).toBe(3000);
    expect(result.DATABASE_PORT).toBe(5432);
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
});
