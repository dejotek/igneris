import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerModule, ThrottlerStorage } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  UserRole,
  UserStatus,
  VerificationCodePurpose,
} from '@igneris/contracts';
import request from 'supertest';
import { DataSource } from 'typeorm';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { configureApp } from '../src/config/configure-app.js';
import { createDatabaseOptions } from '../src/database/database.options.js';
import { CreateAuthModel1797258420228 } from '../src/database/migrations/1797258420228-CreateAuthModel.js';
import { AuthModule } from '../src/modules/auth/auth.module.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { Session } from '../src/modules/auth/entities/session.entity.js';
import { VerificationCode } from '../src/modules/auth/entities/verification-code.entity.js';
import { JwtAuthGuard } from '../src/modules/auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/modules/auth/guards/roles.guard.js';
import { PasswordService } from '../src/modules/auth/password.service.js';
import {
  VERIFICATION_CODE_COOLDOWN_MS,
  VERIFICATION_CODE_MAX_ATTEMPTS,
  VERIFICATION_CODE_MAX_PER_HOUR,
} from '../src/modules/auth/verification-codes.service.js';
import { DepartmentsModule } from '../src/modules/departments/departments.module.js';
import { DepartmentsService } from '../src/modules/departments/departments.service.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import type {
  SendEmailVerificationCodeInput,
  SendPasswordChangedNotificationInput,
  SendPasswordResetCodeInput,
} from '../src/modules/mail/mail.service.js';
import { User } from '../src/modules/users/entities/user.entity.js';
import { UsersModule } from '../src/modules/users/users.module.js';
import { UsersService } from '../src/modules/users/users.service.js';
import {
  assertConnectedToTestDatabase,
  getTestDatabaseEnvironment,
} from './test-database.helper.js';

describe('Auth password recovery, reset, change, and login consistency (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let departmentsService: DepartmentsService;
  let usersService: UsersService;
  let authService: AuthService;
  let passwordService: PasswordService;
  let throttlerStorage: ThrottlerStorage & {
    onApplicationShutdown?: () => void;
  };
  let departmentId: string;

  const verificationEmails: SendEmailVerificationCodeInput[] = [];
  const resetEmails: SendPasswordResetCodeInput[] = [];
  const changeNotifications: SendPasswordChangedNotificationInput[] = [];
  let shouldFailResetSmtp = false;
  let shouldFailNotificationSmtp = false;

  async function createActiveUser(
    email: string,
    password: string,
    role: UserRole = UserRole.MEMBER,
  ): Promise<User> {
    const now = new Date();
    const created = await usersService.createAccount({
      departmentId,
      email,
      password,
      role,
      approvedAt: now,
      approvedById: null,
    });

    await dataSource
      .getRepository(User)
      .update(
        { id: created.id },
        { emailVerifiedAt: now, status: UserStatus.ACTIVE },
      );

    return dataSource.getRepository(User).findOneByOrFail({ id: created.id });
  }

  beforeAll(async () => {
    const testDbEnv = getTestDatabaseEnvironment();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              JWT_ACCESS_SECRET:
                'e2e_password_jwt_access_secret_min_32_bytes_value',
              VERIFICATION_CODE_HMAC_SECRET:
                'e2e_password_hmac_secret_min_32_bytes_distinct_ky',
              SMTP_HOST: 'localhost',
              SMTP_PORT: 1025,
              SMTP_SECURE: false,
              SMTP_REQUIRE_TLS: false,
              SMTP_FROM: 'no-reply@igneris.local',
            }),
          ],
        }),
        ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]),
        TypeOrmModule.forRoot({
          ...createDatabaseOptions(testDbEnv),
          migrations: [CreateAuthModel1797258420228],
          logging: false,
        }),
        DepartmentsModule,
        UsersModule,
        AuthModule,
      ],
      providers: [
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    })
      .overrideProvider(MailService)
      .useValue({
        sendEmailVerificationCode: async (
          input: SendEmailVerificationCodeInput,
        ) => {
          verificationEmails.push(input);
        },
        sendPasswordResetCode: async (input: SendPasswordResetCodeInput) => {
          if (shouldFailResetSmtp) {
            throw new Error('SMTP delivery failed');
          }
          resetEmails.push(input);
        },
        sendPasswordChangedNotification: async (
          input: SendPasswordChangedNotificationInput,
        ) => {
          if (shouldFailNotificationSmtp) {
            throw new Error('SMTP notification failed');
          }
          changeNotifications.push(input);
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app, 'test');
    await app.init();

    dataSource = app.get(DataSource);
    departmentsService = app.get(DepartmentsService);
    usersService = app.get(UsersService);
    authService = app.get(AuthService);
    passwordService = app.get(PasswordService);
    throttlerStorage = app.get(ThrottlerStorage);

    await assertConnectedToTestDatabase(dataSource);
    await dataSource.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await dataSource.runMigrations();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(async () => {
    verificationEmails.length = 0;
    resetEmails.length = 0;
    changeNotifications.length = 0;
    shouldFailResetSmtp = false;
    shouldFailNotificationSmtp = false;
    throttlerStorage.onApplicationShutdown?.();
    vi.restoreAllMocks();

    await dataSource.query(`
      TRUNCATE TABLE
        verification_codes,
        refresh_tokens,
        sessions,
        users,
        departments
      CASCADE
    `);

    const department = await departmentsService.create({
      name: 'OSP Reset',
      address: 'ul. Strazacka 5',
    });
    departmentId = department.id;
  });

  it('returns generic 202 for forgot-password, sends code for ACTIVE without revoking sessions, resets password atomically, and revokes all sessions', async () => {
    const oldPassword = 'stare bezpieczne haslo 2026!';
    const newPassword = 'nowe bezpieczne haslo 2026!!';
    const user = await createActiveUser(
      'active.reset@example.test',
      oldPassword,
    );

    const login1 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: oldPassword })
      .expect(200);
    const login2 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: oldPassword })
      .expect(200);

    const unknownRes = await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'missing@example.test' })
      .expect(202);

    const existingRes = await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: '  ACTIVE.Reset@Example.Test ' })
      .expect(202);

    expect(existingRes.body).toEqual(unknownRes.body);
    expect(resetEmails).toHaveLength(1);
    expect(resetEmails[0].to).toBe(user.email);
    expect(resetEmails[0].code).toMatch(/^\d{6}$/);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login1.body.accessToken}`)
      .expect(200);

    shouldFailNotificationSmtp = true;
    const resetCode = resetEmails[0].code;

    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        email: user.email,
        code: resetCode,
        newPassword,
      })
      .expect(204);

    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        email: user.email,
        code: resetCode,
        newPassword: 'kolejne nowe haslo testowe!',
      })
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login1.body.accessToken}`)
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login2.body.accessToken}`)
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: login1.body.refreshToken })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: oldPassword })
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: newPassword })
      .expect(200);
  });

  it('enforces purpose separation, attempt limit, expiry, and send limits (cooldown + hourly)', async () => {
    const initialPassword = 'poczatkowe haslo testowe 2026';
    const recoveredPassword = 'odzyskane haslo testowe 2026!';

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'unverified.reset@example.test',
        password: initialPassword,
      })
      .expect(202);

    const emailVerifyCode = verificationEmails[0].code;
    const user = await dataSource
      .getRepository(User)
      .findOneByOrFail({ email: 'unverified.reset@example.test' });

    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        email: user.email,
        code: emailVerifyCode,
        newPassword: recoveredPassword,
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: user.email })
      .expect(202);

    expect(resetEmails).toHaveLength(1);
    const resetCode = resetEmails[0].code;

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: user.email,
        password: initialPassword,
        code: resetCode,
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: user.email })
      .expect(202);
    expect(resetEmails).toHaveLength(1);

    const wrongCode = resetCode === '000000' ? '000001' : '000000';
    for (
      let attempt = 1;
      attempt <= VERIFICATION_CODE_MAX_ATTEMPTS;
      attempt++
    ) {
      throttlerStorage.onApplicationShutdown?.();
      await request(app.getHttpServer())
        .post('/api/v1/auth/reset-password')
        .send({
          email: user.email,
          code: wrongCode,
          newPassword: recoveredPassword,
        })
        .expect(400);

      const stored = await dataSource
        .getRepository(VerificationCode)
        .findOneByOrFail({
          userId: user.id,
          purpose: VerificationCodePurpose.PASSWORD_RESET,
        });
      expect(stored.attempts).toBe(attempt);
    }

    throttlerStorage.onApplicationShutdown?.();
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        email: user.email,
        code: resetCode,
        newPassword: recoveredPassword,
      })
      .expect(400);

    const codeRepo = dataSource.getRepository(VerificationCode);
    await codeRepo.update(
      { userId: user.id, purpose: VerificationCodePurpose.PASSWORD_RESET },
      {
        createdAt: new Date(Date.now() - VERIFICATION_CODE_COOLDOWN_MS - 5000),
      },
    );

    throttlerStorage.onApplicationShutdown?.();
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: user.email })
      .expect(202);
    expect(resetEmails).toHaveLength(2);
    const expiredCode = resetEmails[1].code;

    await codeRepo
      .createQueryBuilder()
      .update(VerificationCode)
      .set({
        createdAt: new Date(Date.now() - 20 * 60 * 1000),
        expiresAt: new Date(Date.now() - 10 * 60 * 1000),
      })
      .where('user_id = :userId AND purpose = :purpose AND used_at IS NULL', {
        userId: user.id,
        purpose: VerificationCodePurpose.PASSWORD_RESET,
      })
      .execute();

    throttlerStorage.onApplicationShutdown?.();
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        email: user.email,
        code: expiredCode,
        newPassword: recoveredPassword,
      })
      .expect(400);

    throttlerStorage.onApplicationShutdown?.();
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: user.email })
      .expect(202);
    expect(resetEmails).toHaveLength(3);

    throttlerStorage.onApplicationShutdown?.();
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        email: user.email,
        code: resetEmails[2].code,
        newPassword: recoveredPassword,
      })
      .expect(204);

    const updatedPending = await dataSource
      .getRepository(User)
      .findOneByOrFail({ id: user.id });
    expect(updatedPending.status).toBe(UserStatus.PENDING);
    expect(updatedPending.emailVerifiedAt).toBeNull();
    expect(updatedPending.approvedAt).toBeNull();
    expect(updatedPending.role).toBe(UserRole.MEMBER);
    expect(changeNotifications).toEqual([{ to: user.email }]);

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: user.email,
        password: recoveredPassword,
        code: emailVerifyCode,
      })
      .expect(400);

    await codeRepo.update(
      { userId: user.id, purpose: VerificationCodePurpose.EMAIL_VERIFICATION },
      {
        createdAt: new Date(Date.now() - VERIFICATION_CODE_COOLDOWN_MS - 5000),
      },
    );

    throttlerStorage.onApplicationShutdown?.();
    await request(app.getHttpServer())
      .post('/api/v1/auth/resend-verification-code')
      .send({ email: user.email })
      .expect(202);

    const newVerifyCode = verificationEmails.at(-1)!.code;
    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: user.email,
        password: recoveredPassword,
        code: newVerifyCode,
      })
      .expect(200)
      .expect((res) => expect(res.body.status).toBe(UserStatus.PENDING));

    const existingResetCount = await codeRepo.countBy({
      userId: user.id,
      purpose: VerificationCodePurpose.PASSWORD_RESET,
    });
    for (let i = existingResetCount; i < VERIFICATION_CODE_MAX_PER_HOUR; i++) {
      const createdAt = new Date(Date.now() - (10 - i) * 120_000);
      await codeRepo.insert({
        userId: user.id,
        purpose: VerificationCodePurpose.PASSWORD_RESET,
        codeHash: `${i}`.repeat(64),
        createdAt,
        expiresAt: new Date(createdAt.getTime() + 600_000),
        usedAt: new Date(createdAt.getTime() + 1_000),
        attempts: 0,
      });
    }

    const beforeHourlyLimit = resetEmails.length;
    throttlerStorage.onApplicationShutdown?.();
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: user.email })
      .expect(202);
    expect(resetEmails).toHaveLength(beforeHourlyLimit);
  });

  it('denies password recovery and reset for BLOCKED and REJECTED accounts', async () => {
    const password = 'haslo konta zablokowanego 2026';

    for (const status of [UserStatus.BLOCKED, UserStatus.REJECTED]) {
      const email = `${status.toLowerCase()}.reset@example.test`;
      const user = await createActiveUser(email, password);

      throttlerStorage.onApplicationShutdown?.();
      await request(app.getHttpServer())
        .post('/api/v1/auth/forgot-password')
        .send({ email })
        .expect(202);
      const issuedCode = resetEmails.at(-1)!.code;

      await dataSource.getRepository(User).update({ id: user.id }, { status });

      const countBefore = resetEmails.length;
      throttlerStorage.onApplicationShutdown?.();
      await request(app.getHttpServer())
        .post('/api/v1/auth/forgot-password')
        .send({ email })
        .expect(202);
      expect(resetEmails).toHaveLength(countBefore);

      throttlerStorage.onApplicationShutdown?.();
      await request(app.getHttpServer())
        .post('/api/v1/auth/reset-password')
        .send({
          email,
          code: issuedCode,
          newPassword: 'proba odzyskania konta 2026!',
        })
        .expect(400);

      const reloaded = await dataSource
        .getRepository(User)
        .findOneByOrFail({ id: user.id });
      expect(reloaded.status).toBe(status);
    }
  });

  it('changes password for authenticated user, revokes all sessions and unused reset codes, and prevents stale session creation during concurrent login', async () => {
    const oldPassword = 'obecne haslo uzytkownika 2026';
    const newPassword = 'zmienione haslo uzytkownika 26';
    const user = await createActiveUser(
      'change.pass@example.test',
      oldPassword,
    );

    await request(app.getHttpServer())
      .post('/api/v1/auth/change-password')
      .send({ currentPassword: oldPassword, newPassword })
      .expect(401);

    const session1 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: oldPassword })
      .expect(200);
    const session2 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: oldPassword })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: user.email })
      .expect(202);
    const unusedResetCode = resetEmails[0].code;

    await request(app.getHttpServer())
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${session1.body.accessToken}`)
      .send({
        currentPassword: 'zle aktualne haslo testowe 26',
        newPassword,
      })
      .expect(400)
      .expect((res) => expect(res.body.code).toBe('INVALID_CURRENT_PASSWORD'));

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${session1.body.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${session1.body.accessToken}`)
      .send({ currentPassword: oldPassword, newPassword })
      .expect(204);

    expect(changeNotifications).toEqual([{ to: user.email }]);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${session1.body.accessToken}`)
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${session2.body.accessToken}`)
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        email: user.email,
        code: unusedResetCode,
        newPassword: 'jeszcze inne haslo testowe 2026',
      })
      .expect(400);

    const latestPassword = 'najnowsze haslo po wyscigu 26';
    const realVerify = passwordService.verify.bind(passwordService);
    let triggeredConcurrentChange = false;

    vi.spyOn(passwordService, 'verify').mockImplementation(
      async (hash: string, plain: string) => {
        const valid = await realVerify(hash, plain);

        if (valid && plain === newPassword && !triggeredConcurrentChange) {
          triggeredConcurrentChange = true;
          await authService.changePassword(user.id, {
            currentPassword: newPassword,
            newPassword: latestPassword,
          });
        }

        return valid;
      },
    );

    throttlerStorage.onApplicationShutdown?.();
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: newPassword })
      .expect(401)
      .expect((res) => expect(res.body.code).toBe('INVALID_CREDENTIALS'));

    expect(triggeredConcurrentChange).toBe(true);

    const activeSessions = await dataSource
      .getRepository(Session)
      .createQueryBuilder('session')
      .where('session.userId = :userId', { userId: user.id })
      .andWhere('session.revokedAt IS NULL')
      .getCount();
    expect(activeSessions).toBe(0);

    vi.restoreAllMocks();
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: latestPassword })
      .expect(200);
  });
});
