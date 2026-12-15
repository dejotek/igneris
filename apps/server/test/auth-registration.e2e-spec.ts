import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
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
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { configureApp } from '../src/config/configure-app.js';
import { createDatabaseOptions } from '../src/database/database.options.js';
import { CreateAuthModel1797258420228 } from '../src/database/migrations/1797258420228-CreateAuthModel.js';
import { SwitchToStatefulSessions1797350000000 } from '../src/database/migrations/1797350000000-SwitchToStatefulSessions.js';
import { AuthModule } from '../src/modules/auth/auth.module.js';
import { VerificationCode } from '../src/modules/auth/entities/verification-code.entity.js';
import { PasswordService } from '../src/modules/auth/password.service.js';
import {
  VERIFICATION_CODE_COOLDOWN_MS,
  VERIFICATION_CODE_MAX_ATTEMPTS,
  VERIFICATION_CODE_MAX_PER_HOUR,
  VerificationCodesService,
} from '../src/modules/auth/verification-codes.service.js';
import { DepartmentsModule } from '../src/modules/departments/departments.module.js';
import { DepartmentsService } from '../src/modules/departments/departments.service.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import type { SendEmailVerificationCodeInput } from '../src/modules/mail/mail.service.js';
import { User } from '../src/modules/users/entities/user.entity.js';
import { UsersModule } from '../src/modules/users/users.module.js';
import { UsersService } from '../src/modules/users/users.service.js';
import {
  assertConnectedToTestDatabase,
  getTestDatabaseEnvironment,
} from './test-database.helper.js';

describe('Auth registration, verification, resend, and throttling (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let departmentsService: DepartmentsService;
  let usersService: UsersService;
  let passwordService: PasswordService;
  let verificationCodesService: VerificationCodesService;
  let throttlerStorage: ThrottlerStorage & {
    onApplicationShutdown?: () => void;
  };

  const sentEmails: SendEmailVerificationCodeInput[] = [];
  let shouldFailSmtp = false;

  beforeAll(async () => {
    const testDbEnv = getTestDatabaseEnvironment();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              VERIFICATION_CODE_HMAC_SECRET:
                'e2e_verification_code_hmac_secret_min_32_bytes_key',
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
          migrations: [
            CreateAuthModel1797258420228,
            SwitchToStatefulSessions1797350000000,
          ],
          logging: false,
        }),
        DepartmentsModule,
        UsersModule,
        AuthModule,
      ],
    })
      .overrideProvider(MailService)
      .useValue({
        sendEmailVerificationCode: async (
          input: SendEmailVerificationCodeInput,
        ) => {
          if (shouldFailSmtp) {
            throw new Error('SMTP delivery failed');
          }
          sentEmails.push(input);
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app, 'test');
    await app.init();

    dataSource = app.get(DataSource);
    departmentsService = app.get(DepartmentsService);
    usersService = app.get(UsersService);
    passwordService = app.get(PasswordService);
    verificationCodesService = app.get(VerificationCodesService);
    throttlerStorage = app.get(ThrottlerStorage);

    await assertConnectedToTestDatabase(dataSource);
    await dataSource.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await dataSource.runMigrations();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(async () => {
    sentEmails.length = 0;
    shouldFailSmtp = false;
    throttlerStorage.onApplicationShutdown?.();

    await dataSource.query(`
      TRUNCATE TABLE
        verification_codes,
        sessions,
        users,
        departments
      CASCADE
    `);

    await departmentsService.create({
      name: 'OSP Testowa',
      address: 'ul. Remizowa 1',
    });
  });

  it('registers MEMBER/PENDING account, rejects forbidden DTO fields, normalizes email, and does not overwrite duplicates', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'forbidden@example.test',
        password: 'bezpieczne haslo testowe 123',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
      })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/)
      .expect((res) => {
        expect(res.body.code).toBe('VALIDATION_ERROR');
        expect(res.body.fieldErrors.role).toEqual(['Niedozwolone pole.']);
        expect(res.body.fieldErrors.status).toEqual(['Niedozwolone pole.']);
      });

    const originalPassword = '  pierwsze haslo testowe 🔥  ';
    const firstResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: '  New.Member@Example.Test  ',
        password: originalPassword,
      })
      .expect(202);

    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0].to).toBe('new.member@example.test');
    expect(sentEmails[0].code).toMatch(/^\d{6}$/);

    const savedUser = await dataSource
      .getRepository(User)
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: 'new.member@example.test' })
      .getOneOrFail();

    expect(savedUser.role).toBe(UserRole.MEMBER);
    expect(savedUser.status).toBe(UserStatus.PENDING);
    expect(savedUser.emailVerifiedAt).toBeNull();
    expect(savedUser.approvedAt).toBeNull();
    expect(savedUser.approvedById).toBeNull();

    const storedCode = await dataSource
      .getRepository(VerificationCode)
      .createQueryBuilder('code')
      .addSelect('code.codeHash')
      .where('code.userId = :userId', { userId: savedUser.id })
      .getOneOrFail();

    expect(storedCode.purpose).toBe(VerificationCodePurpose.EMAIL_VERIFICATION);
    expect(storedCode.codeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(storedCode.codeHash).not.toContain(sentEmails[0].code);

    const duplicateResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'NEW.MEMBER@example.test',
        password: 'zupełnie inne hasło próba nadpisania',
      })
      .expect(202);

    expect(duplicateResponse.body).toEqual(firstResponse.body);
    expect(sentEmails).toHaveLength(1);

    const reloadedUser = await dataSource
      .getRepository(User)
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :id', { id: savedUser.id })
      .getOneOrFail();

    expect(reloadedUser.passwordHash).toBe(savedUser.passwordHash);
    expect(
      await passwordService.verify(reloadedUser.passwordHash, originalPassword),
    ).toBe(true);
  });

  it('returns controlled 503 error when department configuration is missing or invalid', async () => {
    await dataSource.query('TRUNCATE TABLE departments CASCADE');

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'no-dept@example.test',
        password: 'bezpieczne haslo testowe 123',
      })
      .expect(503)
      .expect('Content-Type', /application\/problem\+json/)
      .expect((res) => {
        expect(res.body.code).toBe('DEPARTMENT_NOT_CONFIGURED');
      });
  });

  it('verifies public account (stays PENDING), activates CLI account (becomes ACTIVE), and prevents code reuse or concurrent double verification', async () => {
    const publicPassword = 'haslo publiczne testowe 2026!';
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'public.verify@example.test',
        password: publicPassword,
      })
      .expect(202);

    const publicCode = sentEmails[0].code;

    const [firstAttempt, secondAttempt] = await Promise.all([
      request(app.getHttpServer()).post('/api/v1/auth/verify-email').send({
        email: 'public.verify@example.test',
        password: publicPassword,
        code: publicCode,
      }),
      request(app.getHttpServer()).post('/api/v1/auth/verify-email').send({
        email: 'public.verify@example.test',
        password: publicPassword,
        code: publicCode,
      }),
    ]);

    const statuses = [firstAttempt.status, secondAttempt.status].sort(
      (a, b) => a - b,
    );
    expect(statuses).toEqual([200, 400]);

    const succeededResponse =
      firstAttempt.status === 200 ? firstAttempt : secondAttempt;
    expect(succeededResponse.body.status).toBe(UserStatus.PENDING);

    const verifiedPublicUser = await dataSource
      .getRepository(User)
      .findOneByOrFail({ email: 'public.verify@example.test' });
    expect(verifiedPublicUser.status).toBe(UserStatus.PENDING);
    expect(verifiedPublicUser.emailVerifiedAt).toBeInstanceOf(Date);

    // Issuing another EMAIL_VERIFICATION code for an already-verified user is rejected under lock
    const verifiedIssueResult = await verificationCodesService.issueCode(
      verifiedPublicUser.id,
      VerificationCodePurpose.EMAIL_VERIFICATION,
    );
    expect(verifiedIssueResult).toEqual({ status: 'not_eligible' });

    // Oversized password (>128 Unicode chars) is rejected at DTO validation layer
    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: 'public.verify@example.test',
        password: 'a'.repeat(129),
        code: publicCode,
      })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/)
      .expect((res) => {
        expect(res.body.code).toBe('VALIDATION_ERROR');
        expect(res.body.fieldErrors.password).toEqual([
          'Hasło może zawierać maksymalnie 128 znaków.',
        ]);
      });

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: 'public.verify@example.test',
        password: publicPassword,
        code: publicCode,
      })
      .expect(400)
      .expect((res) => {
        expect(res.body.code).toBe('EMAIL_VERIFICATION_FAILED');
      });

    const [department] = await departmentsService.findAll();
    const cliPassword = 'haslo konta z cli testowe 2026';
    await usersService.createAccount({
      departmentId: department.id,
      email: 'cli.verify@example.test',
      password: cliPassword,
      role: UserRole.ADMIN,
      approvedAt: new Date(),
      approvedById: null,
    });

    await request(app.getHttpServer())
      .post('/api/v1/auth/resend-verification-code')
      .send({ email: 'cli.verify@example.test' })
      .expect(202);

    const cliCode = sentEmails.at(-1)!.code;

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: 'cli.verify@example.test',
        password: cliPassword,
        code: cliCode,
      })
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe(UserStatus.ACTIVE);
      });

    const activeCliUser = await dataSource
      .getRepository(User)
      .findOneByOrFail({ email: 'cli.verify@example.test' });
    expect(activeCliUser.status).toBe(UserStatus.ACTIVE);
    expect(activeCliUser.emailVerifiedAt).toBeInstanceOf(Date);
    expect(activeCliUser.approvedAt).toBeInstanceOf(Date);
  });

  it('handles wrong password, persists incremented attempt counter across 400 error, enforces 5-attempt limit, and rejects expired codes', async () => {
    const password = 'bezpieczne haslo weryfikacji!';
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'attempts@example.test',
        password,
      })
      .expect(202);

    const validCode = sentEmails[0].code;
    const wrongCode = validCode === '000000' ? '000001' : '000000';

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: 'attempts@example.test',
        password: 'bledne haslo uzytkownika 1234',
        code: wrongCode,
      })
      .expect(400);

    const user = await dataSource
      .getRepository(User)
      .findOneByOrFail({ email: 'attempts@example.test' });

    let activeCode = await dataSource
      .getRepository(VerificationCode)
      .findOneByOrFail({ userId: user.id });
    expect(activeCode.attempts).toBe(0);

    for (
      let attempt = 1;
      attempt <= VERIFICATION_CODE_MAX_ATTEMPTS;
      attempt++
    ) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/verify-email')
        .send({
          email: 'attempts@example.test',
          password,
          code: wrongCode,
        })
        .expect(400);

      activeCode = await dataSource
        .getRepository(VerificationCode)
        .findOneByOrFail({ id: activeCode.id });
      expect(activeCode.attempts).toBe(attempt);
    }

    expect(activeCode.usedAt).toBeInstanceOf(Date);

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: 'attempts@example.test',
        password,
        code: validCode,
      })
      .expect(400);

    const expiredPassword = 'haslo wygaslego kodu testowe!';
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'expired@example.test',
        password: expiredPassword,
      })
      .expect(202);

    const expiredCodeValue = sentEmails.at(-1)!.code;
    const expiredUser = await dataSource
      .getRepository(User)
      .findOneByOrFail({ email: 'expired@example.test' });

    const pastCreatedAt = new Date(Date.now() - 20 * 60 * 1000);
    const pastExpiresAt = new Date(Date.now() - 10 * 60 * 1000);
    await dataSource
      .getRepository(VerificationCode)
      .update(
        { userId: expiredUser.id },
        { createdAt: pastCreatedAt, expiresAt: pastExpiresAt },
      );

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: 'expired@example.test',
        password: expiredPassword,
        code: expiredCodeValue,
      })
      .expect(400);
  });

  it('enforces resend invalidation, 60s cooldown, 5/hour limit, and blocks activation of BLOCKED/REJECTED accounts', async () => {
    const password = 'haslo ponownej wysylki testowe';
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'resend@example.test',
        password,
      })
      .expect(202);

    const firstCode = sentEmails[0].code;
    const user = await dataSource
      .getRepository(User)
      .findOneByOrFail({ email: 'resend@example.test' });

    await request(app.getHttpServer())
      .post('/api/v1/auth/resend-verification-code')
      .send({ email: 'resend@example.test' })
      .expect(202);
    expect(sentEmails).toHaveLength(1);

    await dataSource.getRepository(VerificationCode).update(
      { userId: user.id },
      {
        createdAt: new Date(Date.now() - VERIFICATION_CODE_COOLDOWN_MS - 5_000),
        expiresAt: new Date(Date.now() - 1_000),
      },
    );

    await request(app.getHttpServer())
      .post('/api/v1/auth/resend-verification-code')
      .send({ email: 'resend@example.test' })
      .expect(202);

    expect(sentEmails).toHaveLength(2);
    const secondCode = sentEmails[1].code;

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: 'resend@example.test',
        password,
        code: firstCode,
      })
      .expect(400);

    const codeRepo = dataSource.getRepository(VerificationCode);
    for (let i = 2; i < VERIFICATION_CODE_MAX_PER_HOUR; i++) {
      const createdAt = new Date(Date.now() - (10 - i) * 120_000);
      await codeRepo.insert({
        userId: user.id,
        purpose: VerificationCodePurpose.EMAIL_VERIFICATION,
        codeHash: `${i}`.repeat(64),
        createdAt,
        expiresAt: new Date(createdAt.getTime() + 600_000),
        usedAt: new Date(createdAt.getTime() + 1_000),
        attempts: 0,
      });
    }

    await codeRepo
      .createQueryBuilder()
      .update(VerificationCode)
      .set({
        createdAt: new Date(
          Date.now() - VERIFICATION_CODE_COOLDOWN_MS - 10_000,
        ),
      })
      .where('user_id = :userId AND used_at IS NULL', { userId: user.id })
      .execute();

    throttlerStorage.onApplicationShutdown?.();
    await request(app.getHttpServer())
      .post('/api/v1/auth/resend-verification-code')
      .send({ email: 'resend@example.test' })
      .expect(202);

    expect(sentEmails).toHaveLength(2);

    await dataSource
      .getRepository(User)
      .update({ id: user.id }, { status: UserStatus.BLOCKED });

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: 'resend@example.test',
        password,
        code: secondCode,
      })
      .expect(400);

    await dataSource
      .getRepository(User)
      .update({ id: user.id }, { status: UserStatus.REJECTED });

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({
        email: 'resend@example.test',
        password,
        code: secondCode,
      })
      .expect(400);

    const rejectedUser = await dataSource
      .getRepository(User)
      .findOneByOrFail({ id: user.id });
    expect(rejectedUser.status).toBe(UserStatus.REJECTED);
    expect(rejectedUser.emailVerifiedAt).toBeNull();

    // Issuing EMAIL_VERIFICATION code for REJECTED user is rejected under lock
    const rejectedIssueResult = await verificationCodesService.issueCode(
      rejectedUser.id,
      VerificationCodePurpose.EMAIL_VERIFICATION,
    );
    expect(rejectedIssueResult).toEqual({ status: 'not_eligible' });
  });

  it('preserves registered account on SMTP failure and enforces HTTP 429 RFC 9457 rate limiting', async () => {
    shouldFailSmtp = true;

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'smtp-outage@example.test',
        password: 'haslo przy awarii smtp 2026!',
      })
      .expect(202);

    const savedUser = await dataSource
      .getRepository(User)
      .findOneBy({ email: 'smtp-outage@example.test' });
    expect(savedUser).not.toBeNull();
    expect(savedUser?.status).toBe(UserStatus.PENDING);

    throttlerStorage.onApplicationShutdown?.();
    shouldFailSmtp = false;

    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({
          email: `throttle-${i}@example.test`,
          password: 'haslo testowe limitu 123456',
        })
        .expect(202);
    }

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'throttle-blocked@example.test',
        password: 'haslo testowe limitu 123456',
      })
      .expect(429)
      .expect('Content-Type', /application\/problem\+json/)
      .expect({
        type: 'about:blank',
        title: 'Too Many Requests',
        status: 429,
        code: 'TOO_MANY_REQUESTS',
        detail: 'Przekroczono limit żądań.',
      });
  });
});
