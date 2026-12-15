import { Logger as NestLogger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SafeDatabaseLogger } from './safe-database.logger.js';

describe('SafeDatabaseLogger', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs only generic message, SQLSTATE code, and constraint name without error.message, detail, query, or parameters', () => {
    const errorSpy = vi
      .spyOn(NestLogger.prototype, 'error')
      .mockImplementation(() => undefined);

    const logger = new SafeDatabaseLogger();
    const sensitivePassword = 'super-secret-password-value';
    const sensitiveHash =
      '$argon2id$v=19$m=19456,t=2,p=1$c2FsdA$aGFzaC12YWx1ZQ';

    const pgError = Object.assign(
      new Error(
        `duplicate key value for ${sensitivePassword} violates unique constraint "uq_users_email"`,
      ),
      {
        code: '23505',
        constraint: 'uq_users_email',
        detail: `Key (password_hash)=(${sensitiveHash}) already exists.`,
      },
    );

    const logQueryError = logger.logQueryError.bind(logger) as (
      error: string | Error,
      query: string,
      parameters?: unknown[],
    ) => void;

    logQueryError(
      pgError,
      'INSERT INTO "users"("email", "password_hash") VALUES ($1, $2)',
      ['secret-user@example.test', sensitiveHash],
    );

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith(
      'Database query failed (code=23505, constraint=uq_users_email)',
    );

    const loggedMessage = String(errorSpy.mock.calls[0]?.[0] ?? '');
    expect(loggedMessage).not.toContain(sensitivePassword);
    expect(loggedMessage).not.toContain(sensitiveHash);
    expect(loggedMessage).not.toContain('secret-user@example.test');
    expect(loggedMessage).not.toContain('INSERT INTO');
    expect(loggedMessage).not.toContain('Key (password_hash)');
  });

  it('logs only generic message when error is passed as a string or lacks PostgreSQL metadata', () => {
    const errorSpy = vi
      .spyOn(NestLogger.prototype, 'error')
      .mockImplementation(() => undefined);

    const logger = new SafeDatabaseLogger();
    const logQueryError = logger.logQueryError.bind(logger) as (
      error: string | Error,
      query: string,
    ) => void;

    logQueryError(
      'sensitive error string with secret-token-12345',
      'SELECT * FROM "users" WHERE "email" = $1',
    );
    logQueryError(
      new Error('raw message containing secret-password-99999'),
      'UPDATE "users" SET "password_hash" = $1',
    );

    expect(errorSpy).toHaveBeenNthCalledWith(1, 'Database query failed');
    expect(errorSpy).toHaveBeenNthCalledWith(2, 'Database query failed');
  });
});
