import 'reflect-metadata';
import {
  UserRole,
  UserStatus,
  VerificationCodePurpose,
} from '@igneris/contracts';
import { DataSource, QueryFailedError } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createDatabaseOptions } from '../src/database/database.options.js';
import { CreateAuthModel1797258420228 } from '../src/database/migrations/1797258420228-CreateAuthModel.js';
import { SwitchToStatefulSessions1797350000000 } from '../src/database/migrations/1797350000000-SwitchToStatefulSessions.js';
import { Session } from '../src/modules/auth/entities/session.entity.js';
import { VerificationCode } from '../src/modules/auth/entities/verification-code.entity.js';
import { Department } from '../src/modules/departments/entities/department.entity.js';
import { User } from '../src/modules/users/entities/user.entity.js';
import {
  assertConnectedToTestDatabase,
  getTestDatabaseEnvironment,
} from './test-database.helper.js';

const NON_EXISTENT_UUID = '00000000-0000-4000-8000-000000000001';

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
      migrations: [
        CreateAuthModel1797258420228,
        SwitchToStatefulSessions1797350000000,
      ],
      logging: false,
    });

    await dataSource.initialize();
    await assertConnectedToTestDatabase(dataSource);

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
        'SwitchToStatefulSessions1797350000000',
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
        'sessions',
        'users',
        'verification_codes',
      ]);

      const sessionColumnsAfterUp = (await dataSource.query(`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'sessions'
        ORDER BY column_name
      `)) as Array<{ column_name: string }>;

      expect(sessionColumnsAfterUp.map((row) => row.column_name)).toEqual([
        'created_at',
        'expires_at',
        'id',
        'last_activity_at',
        'revoked_at',
        'token_hash',
        'user_id',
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

      // Revert second migration (SwitchToStatefulSessions) -> restores previous schema
      await dataSource.undoLastMigration();

      const tablesAfterFirstDown = (await dataSource.query(`
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY tablename
      `)) as Array<{ tablename: string }>;

      expect(tablesAfterFirstDown.map((row) => row.tablename)).toEqual([
        'departments',
        'migrations',
        'refresh_tokens',
        'sessions',
        'users',
        'verification_codes',
      ]);

      const sessionColumnsAfterFirstDown = (await dataSource.query(`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'sessions'
        ORDER BY column_name
      `)) as Array<{ column_name: string }>;

      expect(
        sessionColumnsAfterFirstDown.map((row) => row.column_name),
      ).toEqual(['created_at', 'expires_at', 'id', 'revoked_at', 'user_id']);

      // Revert first migration (CreateAuthModel) -> empty public schema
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
      expect(reapplied).toHaveLength(2);
    });
  });

  describe('entity defaults, constraints, and relations', () => {
    let department: Department;

    beforeEach(async () => {
      await dataSource.query(`
        TRUNCATE TABLE
          verification_codes,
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

      const now = new Date();
      const session = await sessionRepo.save(
        sessionRepo.create({
          userId: savedUser.id,
          tokenHash: 'a'.repeat(64),
          createdAt: now,
          lastActivityAt: now,
          expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        }),
      );

      const loadedSession = await sessionRepo.findOneByOrFail({
        id: session.id,
      });
      expect(loadedSession.tokenHash).toBeUndefined();
      expect(loadedSession.lastActivityAt).toBeInstanceOf(Date);

      const sessionWithHash = await sessionRepo
        .createQueryBuilder('session')
        .addSelect('session.tokenHash')
        .where('session.id = :id', { id: session.id })
        .getOneOrFail();
      expect(sessionWithHash.tokenHash).toBe('a'.repeat(64));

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

    it('enforces foreign keys across departments, users, sessions, and verification_codes', async () => {
      const departmentRepo = dataSource.getRepository(Department);
      const userRepo = dataSource.getRepository(User);
      const sessionRepo = dataSource.getRepository(Session);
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

      const now = new Date();
      await expectPostgresError(
        () =>
          sessionRepo.insert({
            userId: NON_EXISTENT_UUID,
            tokenHash: 'c'.repeat(64),
            createdAt: now,
            lastActivityAt: now,
            expiresAt: new Date(now.getTime() + 60_000),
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

    it('enforces unique non-blank session tokenHash, valid activity timestamps, and allows multiple sessions per user', async () => {
      const userRepo = dataSource.getRepository(User);
      const sessionRepo = dataSource.getRepository(Session);

      const user1 = await userRepo.save(
        userRepo.create({
          departmentId: department.id,
          email: 'session-user-1@example.test',
          passwordHash: 'synthetic-hash',
        }),
      );

      const user2 = await userRepo.save(
        userRepo.create({
          departmentId: department.id,
          email: 'session-user-2@example.test',
          passwordHash: 'synthetic-hash',
        }),
      );

      const now = new Date();
      const expiresAt = new Date(now.getTime() + 60_000);

      await sessionRepo.insert({
        userId: user1.id,
        tokenHash: '1'.repeat(64),
        createdAt: now,
        lastActivityAt: now,
        expiresAt,
      });

      // Duplicate tokenHash rejected even for a different user
      await expectPostgresError(
        () =>
          sessionRepo.insert({
            userId: user2.id,
            tokenHash: '1'.repeat(64),
            createdAt: now,
            lastActivityAt: now,
            expiresAt,
          }),
        '23505',
        'uq_sessions_token_hash',
      );

      // Blank tokenHash rejected
      await expectPostgresError(
        () =>
          sessionRepo.insert({
            userId: user1.id,
            tokenHash: '   ',
            createdAt: now,
            lastActivityAt: now,
            expiresAt,
          }),
        '23514',
        'chk_sessions_token_hash_not_blank',
      );

      // lastActivityAt earlier than createdAt rejected
      await expectPostgresError(
        () =>
          sessionRepo.insert({
            userId: user1.id,
            tokenHash: '2'.repeat(64),
            createdAt: now,
            lastActivityAt: new Date(now.getTime() - 1000),
            expiresAt,
          }),
        '23514',
        'chk_sessions_last_activity_not_before_created',
      );

      // Multiple distinct sessions for the same user are allowed
      await sessionRepo.insert({
        userId: user1.id,
        tokenHash: '3'.repeat(64),
        createdAt: now,
        lastActivityAt: now,
        expiresAt,
      });

      const user1Sessions = await sessionRepo.findBy({ userId: user1.id });
      expect(user1Sessions).toHaveLength(2);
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
            tokenHash: '7'.repeat(64),
            createdAt: now,
            lastActivityAt: now,
            expiresAt: new Date(now.getTime() - 1000),
          }),
        '23514',
        'chk_sessions_expires_after_created',
      );
    });
  });
});
