import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnvFile } from 'node:process';
import {
  UserRole,
  UserStatus,
  VerificationCodePurpose,
} from '@igneris/contracts';
import { DataSource, QueryFailedError } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createDatabaseOptions } from '../src/database/database.options.js';
import { CreateAuthModel1797258420228 } from '../src/database/migrations/1797258420228-CreateAuthModel.js';
import { RefreshToken } from '../src/modules/auth/entities/refresh-token.entity.js';
import { Session } from '../src/modules/auth/entities/session.entity.js';
import { VerificationCode } from '../src/modules/auth/entities/verification-code.entity.js';
import { Department } from '../src/modules/departments/entities/department.entity.js';
import { User } from '../src/modules/users/entities/user.entity.js';

const testEnvFile = resolve(process.cwd(), '.env.test');

if (existsSync(testEnvFile)) {
  loadEnvFile(testEnvFile);
}

const NON_EXISTENT_UUID = '00000000-0000-4000-8000-000000000001';

function getTestDatabaseEnvironment() {
  const host = process.env.TEST_DATABASE_HOST?.trim();
  const rawPort = process.env.TEST_DATABASE_PORT?.trim();
  const databaseName = process.env.TEST_DATABASE_NAME?.trim();
  const username = process.env.TEST_DATABASE_USER?.trim();
  const password = process.env.TEST_DATABASE_PASSWORD?.trim();

  const missingVariables: string[] = [];

  if (!host) missingVariables.push('TEST_DATABASE_HOST');
  if (!rawPort) missingVariables.push('TEST_DATABASE_PORT');
  if (!databaseName) missingVariables.push('TEST_DATABASE_NAME');
  if (!username) missingVariables.push('TEST_DATABASE_USER');
  if (!password) missingVariables.push('TEST_DATABASE_PASSWORD');

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing explicit test database configuration: ${missingVariables.join(', ')}. Configure apps/server/.env.test (from .env.test.example) or set TEST_DATABASE_* environment variables.`,
    );
  }

  const port = Number(rawPort);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      'Invalid TEST_DATABASE_PORT value. Expected an integer between 1 and 65535.',
    );
  }

  const resolvedHost = host as string;
  const resolvedDatabaseName = databaseName as string;
  const resolvedUsername = username as string;
  const resolvedPassword = password as string;

  const devDatabaseName = process.env.DATABASE_NAME?.trim();
  const devDatabaseUser = process.env.DATABASE_USER?.trim();

  if (!/_test$/i.test(resolvedDatabaseName)) {
    throw new Error(
      `Refusing to run destructive database tests against non-test database "${resolvedDatabaseName}". TEST_DATABASE_NAME must end with "_test".`,
    );
  }

  if (devDatabaseName && resolvedDatabaseName === devDatabaseName) {
    throw new Error(
      `Refusing to run destructive database tests against DATABASE_NAME "${devDatabaseName}". Use a dedicated test database.`,
    );
  }

  if (devDatabaseUser && resolvedUsername === devDatabaseUser) {
    throw new Error(
      `Refusing to run destructive database tests with DATABASE_USER "${devDatabaseUser}". Use a dedicated test database user.`,
    );
  }

  return {
    DATABASE_HOST: resolvedHost,
    DATABASE_PORT: port,
    DATABASE_NAME: resolvedDatabaseName,
    DATABASE_USER: resolvedUsername,
    DATABASE_PASSWORD: resolvedPassword,
  };
}

async function expectPostgresError(
  action: () => Promise<unknown>,
  expectedCode: string,
  expectedConstraint?: string,
): Promise<void> {
  try {
    await action();
    expect.unreachable(
      `Expected PostgreSQL error ${expectedCode}${expectedConstraint ? ` (${expectedConstraint})` : ''}, but query succeeded.`,
    );
  } catch (error) {
    expect(error).toBeInstanceOf(QueryFailedError);
    const driverError = (
      error as QueryFailedError & {
        driverError?: { code?: string; constraint?: string };
      }
    ).driverError;
    expect(driverError?.code).toBe(expectedCode);

    if (expectedConstraint) {
      expect(driverError?.constraint).toBe(expectedConstraint);
    }
  }
}

describe('Auth database model and migration (PostgreSQL integration)', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    const baseOptions = createDatabaseOptions(getTestDatabaseEnvironment());

    dataSource = new DataSource({
      ...baseOptions,
      migrations: [CreateAuthModel1797258420228],
      logging: false,
    });

    await dataSource.initialize();

    const [{ current_database: currentDb }] = (await dataSource.query(
      'SELECT current_database()',
    )) as [{ current_database: string }];

    if (!/_test$/i.test(currentDb)) {
      throw new Error(
        `Safety check failed: connected to "${currentDb}", expected a *_test database.`,
      );
    }

    await dataSource.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await dataSource.runMigrations();
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  describe('migration up and down on an empty database', () => {
    it('creates all tables and enums on up, removes them cleanly on down, and recreates on up', async () => {
      await dataSource.query(
        'DROP SCHEMA public CASCADE; CREATE SCHEMA public;',
      );

      const applied = await dataSource.runMigrations();
      expect(applied.map((migration) => migration.name)).toEqual([
        'CreateAuthModel1797258420228',
      ]);

      const tablesAfterUp = (await dataSource.query(`
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY tablename
      `)) as Array<{ tablename: string }>;

      expect(tablesAfterUp.map((row) => row.tablename)).toEqual([
        'departments',
        'migrations',
        'refresh_tokens',
        'sessions',
        'users',
        'verification_codes',
      ]);

      const enumsAfterUp = (await dataSource.query(`
        SELECT typname
        FROM pg_type
        WHERE typnamespace = 'public'::regnamespace
          AND typtype = 'e'
        ORDER BY typname
      `)) as Array<{ typname: string }>;

      expect(enumsAfterUp.map((row) => row.typname)).toEqual([
        'user_role_enum',
        'user_status_enum',
        'verification_code_purpose_enum',
      ]);

      await dataSource.undoLastMigration();

      const tablesAfterDown = (await dataSource.query(`
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY tablename
      `)) as Array<{ tablename: string }>;

      expect(tablesAfterDown.map((row) => row.tablename)).toEqual([
        'migrations',
      ]);

      const enumsAfterDown = (await dataSource.query(`
        SELECT typname
        FROM pg_type
        WHERE typnamespace = 'public'::regnamespace
          AND typtype = 'e'
        ORDER BY typname
      `)) as Array<{ typname: string }>;

      expect(enumsAfterDown).toEqual([]);

      const reapplied = await dataSource.runMigrations();
      expect(reapplied).toHaveLength(1);
    });
  });

  describe('entity defaults, constraints, and relations', () => {
    let department: Department;

    beforeEach(async () => {
      await dataSource.query(`
        TRUNCATE TABLE
          verification_codes,
          refresh_tokens,
          sessions,
          users,
          departments
        CASCADE
      `);

      const departmentRepo = dataSource.getRepository(Department);
      department = await departmentRepo.save(
        departmentRepo.create({
          name: 'OSP Testowa',
          address: 'ul. Strazacka 1, 00-001 Testowo',
        }),
      );
    });

    it('sets default role MEMBER and status PENDING and hides hashes from default queries', async () => {
      const userRepo = dataSource.getRepository(User);
      const sessionRepo = dataSource.getRepository(Session);
      const refreshTokenRepo = dataSource.getRepository(RefreshToken);
      const verificationCodeRepo = dataSource.getRepository(VerificationCode);

      const savedUser = await userRepo.save(
        userRepo.create({
          departmentId: department.id,
          email: 'member@example.test',
          passwordHash: 'synthetic-argon2id-hash-placeholder',
        }),
      );

      const loadedUser = await userRepo.findOneByOrFail({ id: savedUser.id });
      expect(loadedUser.role).toBe(UserRole.MEMBER);
      expect(loadedUser.status).toBe(UserStatus.PENDING);
      expect(loadedUser.emailVerifiedAt).toBeNull();
      expect(loadedUser.approvedAt).toBeNull();
      expect(loadedUser.approvedById).toBeNull();
      expect(loadedUser.passwordHash).toBeUndefined();

      const userWithHash = await userRepo
        .createQueryBuilder('user')
        .addSelect('user.passwordHash')
        .where('user.id = :id', { id: savedUser.id })
        .getOneOrFail();
      expect(userWithHash.passwordHash).toBe(
        'synthetic-argon2id-hash-placeholder',
      );

      const session = await sessionRepo.save(
        sessionRepo.create({
          userId: savedUser.id,
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        }),
      );

      const savedToken = await refreshTokenRepo.save(
        refreshTokenRepo.create({
          sessionId: session.id,
          tokenHash: 'a'.repeat(64),
        }),
      );

      const loadedToken = await refreshTokenRepo.findOneByOrFail({
        id: savedToken.id,
      });
      expect(loadedToken.tokenHash).toBeUndefined();

      const savedCode = await verificationCodeRepo.save(
        verificationCodeRepo.create({
          userId: savedUser.id,
          purpose: VerificationCodePurpose.EMAIL_VERIFICATION,
          codeHash: 'b'.repeat(64),
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        }),
      );

      const loadedCode = await verificationCodeRepo.findOneByOrFail({
        id: savedCode.id,
      });
      expect(loadedCode.attempts).toBe(0);
      expect(loadedCode.codeHash).toBeUndefined();
    });

    it('enforces normalized email CHECK and email uniqueness at database level', async () => {
      const userRepo = dataSource.getRepository(User);

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: department.id,
            email: 'Upper@Example.test',
            passwordHash: 'synthetic-hash',
          }),
        '23514',
        'chk_users_email_normalized',
      );

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: department.id,
            email: ' padded@example.test ',
            passwordHash: 'synthetic-hash',
          }),
        '23514',
        'chk_users_email_normalized',
      );

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: department.id,
            email: '',
            passwordHash: 'synthetic-hash',
          }),
        '23514',
        'chk_users_email_normalized',
      );

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: department.id,
            email: '\twhitespace@example.test\n',
            passwordHash: 'synthetic-hash',
          }),
        '23514',
        'chk_users_email_normalized',
      );

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: department.id,
            email: 'blank-hash@example.test',
            passwordHash: '   ',
          }),
        '23514',
        'chk_users_password_hash_not_blank',
      );

      await userRepo.insert({
        departmentId: department.id,
        email: 'unique@example.test',
        passwordHash: 'synthetic-hash',
      });

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: department.id,
            email: 'unique@example.test',
            passwordHash: 'synthetic-hash-2',
          }),
        '23505',
        'uq_users_email',
      );
    });

    it('enforces foreign keys across departments, users, sessions, refresh_tokens, and verification_codes', async () => {
      const departmentRepo = dataSource.getRepository(Department);
      const userRepo = dataSource.getRepository(User);
      const sessionRepo = dataSource.getRepository(Session);
      const refreshTokenRepo = dataSource.getRepository(RefreshToken);
      const verificationCodeRepo = dataSource.getRepository(VerificationCode);

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: NON_EXISTENT_UUID,
            email: 'orphan@example.test',
            passwordHash: 'synthetic-hash',
          }),
        '23503',
      );

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: department.id,
            email: 'bad-approver@example.test',
            passwordHash: 'synthetic-hash',
            approvedAt: new Date(),
            approvedById: NON_EXISTENT_UUID,
          }),
        '23503',
      );

      await expectPostgresError(
        () =>
          sessionRepo.insert({
            userId: NON_EXISTENT_UUID,
            expiresAt: new Date(Date.now() + 60_000),
          }),
        '23503',
      );

      await expectPostgresError(
        () =>
          refreshTokenRepo.insert({
            sessionId: NON_EXISTENT_UUID,
            tokenHash: 'c'.repeat(64),
          }),
        '23503',
      );

      await expectPostgresError(
        () =>
          verificationCodeRepo.insert({
            userId: NON_EXISTENT_UUID,
            purpose: VerificationCodePurpose.EMAIL_VERIFICATION,
            codeHash: 'd'.repeat(64),
            expiresAt: new Date(Date.now() + 60_000),
          }),
        '23503',
      );

      await userRepo.insert({
        departmentId: department.id,
        email: 'bound@example.test',
        passwordHash: 'synthetic-hash',
      });

      await expectPostgresError(
        () => departmentRepo.delete({ id: department.id }),
        '23001',
      );
    });

    it('rejects ACTIVE user without emailVerifiedAt and approvedAt, allows nullable approvedById regardless of role, and forbids self-approval', async () => {
      const userRepo = dataSource.getRepository(User);
      const now = new Date();

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: department.id,
            email: 'active-no-dates@example.test',
            passwordHash: 'synthetic-hash',
            role: UserRole.ADMIN,
            status: UserStatus.ACTIVE,
            emailVerifiedAt: null,
            approvedAt: null,
          }),
        '23514',
        'chk_users_active_requires_verification_and_approval',
      );

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: department.id,
            email: 'active-no-approved@example.test',
            passwordHash: 'synthetic-hash',
            role: UserRole.ADMIN,
            status: UserStatus.ACTIVE,
            emailVerifiedAt: now,
            approvedAt: null,
          }),
        '23514',
        'chk_users_active_requires_verification_and_approval',
      );

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: department.id,
            email: 'active-no-verified@example.test',
            passwordHash: 'synthetic-hash',
            role: UserRole.ADMIN,
            status: UserStatus.ACTIVE,
            emailVerifiedAt: null,
            approvedAt: now,
          }),
        '23514',
        'chk_users_active_requires_verification_and_approval',
      );

      const bootstrapAdmin = await userRepo.save(
        userRepo.create({
          departmentId: department.id,
          email: 'admin@example.test',
          passwordHash: 'synthetic-hash',
          role: UserRole.ADMIN,
          status: UserStatus.ACTIVE,
          emailVerifiedAt: now,
          approvedAt: now,
          approvedById: null,
        }),
      );

      expect(bootstrapAdmin.status).toBe(UserStatus.ACTIVE);
      expect(bootstrapAdmin.approvedById).toBeNull();

      const cliProvisionedMember = await userRepo.save(
        userRepo.create({
          departmentId: department.id,
          email: 'cli-member@example.test',
          passwordHash: 'synthetic-hash',
          role: UserRole.MEMBER,
          status: UserStatus.ACTIVE,
          emailVerifiedAt: now,
          approvedAt: now,
          approvedById: null,
        }),
      );

      expect(cliProvisionedMember.status).toBe(UserStatus.ACTIVE);
      expect(cliProvisionedMember.approvedById).toBeNull();

      const approvedMember = await userRepo.save(
        userRepo.create({
          departmentId: department.id,
          email: 'approved-member@example.test',
          passwordHash: 'synthetic-hash',
          role: UserRole.MEMBER,
          status: UserStatus.ACTIVE,
          emailVerifiedAt: now,
          approvedAt: now,
          approvedById: bootstrapAdmin.id,
        }),
      );

      expect(approvedMember.approvedById).toBe(bootstrapAdmin.id);

      await expectPostgresError(
        () =>
          userRepo.update(
            { id: bootstrapAdmin.id },
            { approvedById: bootstrapAdmin.id },
          ),
        '23514',
        'chk_users_approved_by_consistency',
      );

      await expectPostgresError(
        () =>
          userRepo.insert({
            departmentId: department.id,
            email: 'approver-without-date@example.test',
            passwordHash: 'synthetic-hash',
            approvedAt: null,
            approvedById: bootstrapAdmin.id,
          }),
        '23514',
        'chk_users_approved_by_consistency',
      );
    });

    it('enforces unique tokenHash and at most one unused refresh token per session while preserving used token history', async () => {
      const userRepo = dataSource.getRepository(User);
      const sessionRepo = dataSource.getRepository(Session);
      const refreshTokenRepo = dataSource.getRepository(RefreshToken);

      const user = await userRepo.save(
        userRepo.create({
          departmentId: department.id,
          email: 'session-user@example.test',
          passwordHash: 'synthetic-hash',
        }),
      );

      const session1 = await sessionRepo.save(
        sessionRepo.create({
          userId: user.id,
          expiresAt: new Date(Date.now() + 60_000),
        }),
      );

      const session2 = await sessionRepo.save(
        sessionRepo.create({
          userId: user.id,
          expiresAt: new Date(Date.now() + 60_000),
        }),
      );

      const firstToken = await refreshTokenRepo.save(
        refreshTokenRepo.create({
          sessionId: session1.id,
          tokenHash: '1'.repeat(64),
          usedAt: null,
        }),
      );

      // Duplicate tokenHash rejected even in a different session
      await expectPostgresError(
        () =>
          refreshTokenRepo.insert({
            sessionId: session2.id,
            tokenHash: '1'.repeat(64),
            usedAt: null,
          }),
        '23505',
        'uq_refresh_tokens_token_hash',
      );

      // Second unused token for the same session rejected
      await expectPostgresError(
        () =>
          refreshTokenRepo.insert({
            sessionId: session1.id,
            tokenHash: '2'.repeat(64),
            usedAt: null,
          }),
        '23505',
        'uq_refresh_tokens_active_session',
      );

      // Separate session can have its own active unused token
      await refreshTokenRepo.insert({
        sessionId: session2.id,
        tokenHash: '3'.repeat(64),
        usedAt: null,
      });

      // After marking previous token as used, a new unused token can be issued while keeping history
      await refreshTokenRepo.update(
        { id: firstToken.id },
        { usedAt: new Date() },
      );

      const rotatedToken = await refreshTokenRepo.save(
        refreshTokenRepo.create({
          sessionId: session1.id,
          tokenHash: '4'.repeat(64),
          usedAt: null,
        }),
      );

      await refreshTokenRepo.update(
        { id: rotatedToken.id },
        { usedAt: new Date() },
      );

      await refreshTokenRepo.insert({
        sessionId: session1.id,
        tokenHash: '5'.repeat(64),
        usedAt: null,
      });

      const session1Tokens = await refreshTokenRepo.findBy({
        sessionId: session1.id,
      });
      expect(session1Tokens).toHaveLength(3);
    });

    it('enforces at most one unused verification code per user and purpose while preserving history', async () => {
      const userRepo = dataSource.getRepository(User);
      const verificationCodeRepo = dataSource.getRepository(VerificationCode);

      const user = await userRepo.save(
        userRepo.create({
          departmentId: department.id,
          email: 'codes-user@example.test',
          passwordHash: 'synthetic-hash',
        }),
      );

      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      const firstCode = await verificationCodeRepo.save(
        verificationCodeRepo.create({
          userId: user.id,
          purpose: VerificationCodePurpose.EMAIL_VERIFICATION,
          codeHash: 'e'.repeat(64),
          expiresAt,
          usedAt: null,
        }),
      );

      // Second unused code for the same (userId, purpose) rejected
      await expectPostgresError(
        () =>
          verificationCodeRepo.insert({
            userId: user.id,
            purpose: VerificationCodePurpose.EMAIL_VERIFICATION,
            codeHash: 'f'.repeat(64),
            expiresAt,
            usedAt: null,
          }),
        '23505',
        'uq_verification_codes_active_user_purpose',
      );

      // Different purpose for the same user is allowed simultaneously
      await verificationCodeRepo.insert({
        userId: user.id,
        purpose: VerificationCodePurpose.PASSWORD_RESET,
        codeHash: '9'.repeat(64),
        expiresAt,
        usedAt: null,
      });

      // Marking previous code as used allows a new active code while keeping history
      await verificationCodeRepo.update(
        { id: firstCode.id },
        { usedAt: new Date() },
      );

      await verificationCodeRepo.insert({
        userId: user.id,
        purpose: VerificationCodePurpose.EMAIL_VERIFICATION,
        codeHash: '8'.repeat(64),
        expiresAt,
        usedAt: null,
      });

      const emailCodes = await verificationCodeRepo.findBy({
        userId: user.id,
        purpose: VerificationCodePurpose.EMAIL_VERIFICATION,
      });
      expect(emailCodes).toHaveLength(2);

      // Negative attempts rejected
      await expectPostgresError(
        () =>
          verificationCodeRepo.update({ id: firstCode.id }, { attempts: -1 }),
        '23514',
        'chk_verification_codes_attempts_non_negative',
      );
    });

    it('rejects session with expiresAt not after createdAt', async () => {
      const userRepo = dataSource.getRepository(User);
      const sessionRepo = dataSource.getRepository(Session);

      const user = await userRepo.save(
        userRepo.create({
          departmentId: department.id,
          email: 'expired-session@example.test',
          passwordHash: 'synthetic-hash',
        }),
      );

      const now = new Date();
      await expectPostgresError(
        () =>
          sessionRepo.insert({
            userId: user.id,
            createdAt: now,
            expiresAt: new Date(now.getTime() - 1000),
          }),
        '23514',
        'chk_sessions_expires_after_created',
      );
    });
  });
});
