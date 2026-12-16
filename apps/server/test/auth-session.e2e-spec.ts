import 'reflect-metadata';
import { createHash, randomBytes } from 'node:crypto';
import { Controller, Get } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerModule, ThrottlerStorage } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserRole, UserStatus } from '@igneris/contracts';
import request from 'supertest';
import { DataSource, UpdateQueryBuilder } from 'typeorm';
import type { ObjectLiteral } from 'typeorm';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { AppController } from '../src/app.controller.js';
import { AppService } from '../src/app.service.js';
import { configureApp } from '../src/config/configure-app.js';
import { createDatabaseOptions } from '../src/database/database.options.js';
import { CreateAuthModel1797258420228 } from '../src/database/migrations/1797258420228-CreateAuthModel.js';
import { SwitchToStatefulSessions1797350000000 } from '../src/database/migrations/1797350000000-SwitchToStatefulSessions.js';
import {
  SESSION_ACTIVITY_UPDATE_INTERVAL_MS,
  SESSION_IDLE_TIMEOUT_MS,
  SESSION_MAX_LIFETIME_MS,
} from '../src/modules/auth/auth.constants.js';
import { AuthModule } from '../src/modules/auth/auth.module.js';
import { Roles } from '../src/modules/auth/decorators/roles.decorator.js';
import { Session } from '../src/modules/auth/entities/session.entity.js';
import { RolesGuard } from '../src/modules/auth/guards/roles.guard.js';
import { SessionAuthGuard } from '../src/modules/auth/guards/session-auth.guard.js';
import { DepartmentsModule } from '../src/modules/departments/departments.module.js';
import { DepartmentsService } from '../src/modules/departments/departments.service.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import { User } from '../src/modules/users/entities/user.entity.js';
import { UsersModule } from '../src/modules/users/users.module.js';
import { UsersService } from '../src/modules/users/users.service.js';
import {
  assertConnectedToTestDatabase,
  getTestDatabaseEnvironment,
} from './test-database.helper.js';

@Controller('__auth-test')
class ProtectedTestController {
  @Get('private')
  privateEndpoint() {
    return { scope: 'private' };
  }

  @Roles(UserRole.ADMIN)
  @Get('admin-only')
  adminOnlyEndpoint() {
    return { scope: 'admin' };
  }
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

describe('Auth login, stateful opaque sessions, logout, and guards (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let departmentsService: DepartmentsService;
  let usersService: UsersService;
  let throttlerStorage: ThrottlerStorage & {
    onApplicationShutdown?: () => void;
  };
  let departmentId: string;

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
              VERIFICATION_CODE_HMAC_SECRET:
                'e2e_session_hmac_secret_min_32_bytes_distinct_val',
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
      controllers: [AppController, ProtectedTestController],
      providers: [
        AppService,
        { provide: APP_GUARD, useClass: SessionAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    })
      .overrideProvider(MailService)
      .useValue({
        sendEmailVerificationCode: async () => undefined,
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app, 'test');
    await app.init();

    dataSource = app.get(DataSource);
    departmentsService = app.get(DepartmentsService);
    usersService = app.get(UsersService);
    throttlerStorage = app.get(ThrottlerStorage);

    await assertConnectedToTestDatabase(dataSource);
    await dataSource.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await dataSource.runMigrations();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(async () => {
    throttlerStorage.onApplicationShutdown?.();

    await dataSource.query(`
      TRUNCATE TABLE
        verification_codes,
        sessions,
        users,
        departments
      CASCADE
    `);

    const department = await departmentsService.create({
      name: 'OSP Sesyjna',
      address: 'ul. Strazacka 10',
    });
    departmentId = department.id;
  });

  it('logs in ACTIVE user with opaque token, Cache-Control: no-store, SHA-256 storage, and protects non-ACTIVE accounts without leaking status on wrong password', async () => {
    const password = 'bezpieczne haslo logowania 2026!';
    const activeUser = await createActiveUser(
      'active.member@example.test',
      password,
      UserRole.MEMBER,
    );

    // Non-existent account & wrong password return identical generic 401
    const unknownRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.test', password })
      .expect(401)
      .expect('Content-Type', /application\/problem\+json/);

    const wrongPassRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'active.member@example.test',
        password: 'bledne haslo uzytkownika 2026!',
      })
      .expect(401);

    expect(unknownRes.body).toEqual(wrongPassRes.body);
    expect(unknownRes.body.code).toBe('INVALID_CREDENTIALS');

    // Valid login for ACTIVE account
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: '  ACTIVE.Member@Example.Test ', password })
      .expect(200)
      .expect('Cache-Control', 'no-store');

    expect(Object.keys(loginRes.body).sort()).toEqual([
      'expiresAt',
      'token',
      'user',
    ]);
    expect(loginRes.body.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(loginRes.body.accessToken).toBeUndefined();
    expect(loginRes.body.refreshToken).toBeUndefined();
    expect(loginRes.body.expiresIn).toBeUndefined();
    expect(loginRes.body.user).toEqual({
      id: activeUser.id,
      email: 'active.member@example.test',
      role: UserRole.MEMBER,
      status: UserStatus.ACTIVE,
      departmentId,
    });
    expect(Object.keys(loginRes.body.user).sort()).toEqual([
      'departmentId',
      'email',
      'id',
      'role',
      'status',
    ]);

    // Session token stored only as SHA-256 hash, never raw, with 30-day absolute expiration
    const storedSession = await dataSource
      .getRepository(Session)
      .createQueryBuilder('session')
      .addSelect('session.tokenHash')
      .where('session.userId = :userId', { userId: activeUser.id })
      .getOneOrFail();

    expect(storedSession.tokenHash).toBe(sha256Hex(loginRes.body.token));
    expect(storedSession.tokenHash).not.toBe(loginRes.body.token);
    expect(storedSession.expiresAt.toISOString()).toBe(loginRes.body.expiresAt);
    expect(SESSION_MAX_LIFETIME_MS).toBe(30 * 24 * 60 * 60 * 1000);
    expect(SESSION_IDLE_TIMEOUT_MS).toBe(7 * 24 * 60 * 60 * 1000);
    expect(
      storedSession.expiresAt.getTime() - storedSession.createdAt.getTime(),
    ).toBe(SESSION_MAX_LIFETIME_MS);
    expect(storedSession.lastActivityAt.getTime()).toBe(
      storedSession.createdAt.getTime(),
    );

    // Non-ACTIVE accounts: wrong password returns 401 (no status leak); valid password returns 403
    const statusesToTest: Array<{
      email: string;
      status: UserStatus;
      emailVerifiedAt: Date | null;
      expectedCode: string;
    }> = [
      {
        email: 'pending-unverified@example.test',
        status: UserStatus.PENDING,
        emailVerifiedAt: null,
        expectedCode: 'EMAIL_NOT_VERIFIED',
      },
      {
        email: 'pending-unapproved@example.test',
        status: UserStatus.PENDING,
        emailVerifiedAt: new Date(),
        expectedCode: 'ACCOUNT_PENDING_APPROVAL',
      },
      {
        email: 'rejected@example.test',
        status: UserStatus.REJECTED,
        emailVerifiedAt: new Date(),
        expectedCode: 'ACCOUNT_REJECTED',
      },
      {
        email: 'blocked@example.test',
        status: UserStatus.BLOCKED,
        emailVerifiedAt: new Date(),
        expectedCode: 'ACCOUNT_BLOCKED',
      },
    ];

    for (const testCase of statusesToTest) {
      throttlerStorage.onApplicationShutdown?.();
      const account = await usersService.createAccount({
        departmentId,
        email: testCase.email,
        password,
      });

      await dataSource.getRepository(User).update(
        { id: account.id },
        {
          status: testCase.status,
          emailVerifiedAt: testCase.emailVerifiedAt,
        },
      );

      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: testCase.email, password: 'wrong password 12345' })
        .expect(401)
        .expect((res) => expect(res.body.code).toBe('INVALID_CREDENTIALS'));

      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: testCase.email, password })
        .expect(403)
        .expect((res) => expect(res.body.code).toBe(testCase.expectedCode));
    }

    // Login rate limit (5/min)
    throttlerStorage.onApplicationShutdown?.();
    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@example.test', password })
        .expect(401);
    }

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.test', password })
      .expect(429)
      .expect('Content-Type', /application\/problem\+json/)
      .expect((res) => expect(res.body.code).toBe('TOO_MANY_REQUESTS'));
  });

  it('enforces deny-by-default, public health access, opaque token validation, live DB role/status checks, and 401 vs 403 distinction', async () => {
    const password = 'bezpieczne haslo guardow 2026!';
    const user = await createActiveUser(
      'guard.user@example.test',
      password,
      UserRole.MEMBER,
    );

    // Public route works without token; private routes deny by default (401)
    await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/__auth-test/private')
      .expect(401);
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password })
      .expect(200);

    const { token } = loginRes.body as { token: string };

    // Valid token -> GET /api/v1/auth/me returns exact 5 fields
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect({
        id: user.id,
        email: user.email,
        role: UserRole.MEMBER,
        status: UserStatus.ACTIVE,
        departmentId,
      });

    // Malformed, wrong scheme, and unknown valid-format tokens are rejected with 401
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer not-a-valid-session-token')
      .expect(401)
      .expect((res) => expect(res.body.code).toBe('UNAUTHORIZED'));

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Basic ${token}`)
      .expect(401);

    const unknownToken = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${unknownToken}`)
      .expect(401)
      .expect((res) => expect(res.body.code).toBe('UNAUTHORIZED'));

    // RolesGuard returns 403 for MEMBER on ADMIN-only route, and reads updated role live from DB
    await request(app.getHttpServer())
      .get('/api/v1/__auth-test/admin-only')
      .set('Authorization', `Bearer ${token}`)
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN'));

    await dataSource
      .getRepository(User)
      .update({ id: user.id }, { role: UserRole.ADMIN });

    await request(app.getHttpServer())
      .get('/api/v1/__auth-test/admin-only')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect({ scope: 'admin' });

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect((res) => expect(res.body.role).toBe(UserRole.ADMIN));

    // Blocking user in DB immediately invalidates active session token
    await dataSource
      .getRepository(User)
      .update({ id: user.id }, { status: UserStatus.BLOCKED });

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  it('updates lastActivityAt with 5-minute throttling without extending expiresAt, enforces 7d idle timeout and 30d max lifetime, and removes /auth/refresh', async () => {
    const password = 'bezpieczne haslo limitow 2026!';
    const user = await createActiveUser(
      'lifetime.user@example.test',
      password,
      UserRole.MEMBER,
    );

    // Removed refresh endpoint returns 404
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: randomBytes(32).toString('base64url') })
      .expect(404);

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password })
      .expect(200);

    const token = loginRes.body.token as string;
    const sessionRepo = dataSource.getRepository(Session);
    const initialSession = await sessionRepo.findOneByOrFail({
      userId: user.id,
    });

    // Request within 5-minute throttle interval skips DB write to lastActivityAt
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const afterImmediateRequest = await sessionRepo.findOneByOrFail({
      id: initialSession.id,
    });
    expect(afterImmediateRequest.lastActivityAt.getTime()).toBe(
      initialSession.lastActivityAt.getTime(),
    );
    expect(afterImmediateRequest.expiresAt.getTime()).toBe(
      initialSession.expiresAt.getTime(),
    );

    // Once lastActivityAt is at least 5 minutes old, concurrent requests execute at most one UPDATE
    // without extending expiresAt and all authenticated requests still succeed with HTTP 200
    const staleActivityAt = new Date(
      Date.now() - SESSION_ACTIVITY_UPDATE_INTERVAL_MS - 60_000,
    );
    const earlierCreatedAt = new Date(staleActivityAt.getTime() - 60_000);
    await sessionRepo.update(
      { id: initialSession.id },
      { createdAt: earlierCreatedAt, lastActivityAt: staleActivityAt },
    );

    const affectedCounts: number[] = [];
    let enteredUpdates = 0;
    let releaseBarrier!: () => void;
    const barrier = new Promise<void>((resolve) => {
      releaseBarrier = resolve;
    });

    const originalExecute = Object.getOwnPropertyDescriptor(
      UpdateQueryBuilder.prototype,
      'execute',
    )!.value as (
      this: UpdateQueryBuilder<ObjectLiteral>,
    ) => ReturnType<UpdateQueryBuilder<ObjectLiteral>['execute']>;
    const executeSpy = vi
      .spyOn(UpdateQueryBuilder.prototype, 'execute')
      .mockImplementation(async function (
        this: UpdateQueryBuilder<ObjectLiteral>,
      ) {
        enteredUpdates += 1;
        if (enteredUpdates === 2) {
          releaseBarrier();
        }
        await barrier;

        const result = await originalExecute.call(this);
        affectedCounts.push(result.affected ?? 0);
        return result;
      });

    try {
      const [concurrentRes1, concurrentRes2] = await Promise.all([
        request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', `Bearer ${token}`),
        request(app.getHttpServer())
          .get('/api/v1/auth/me')
          .set('Authorization', `Bearer ${token}`),
      ]);

      expect(concurrentRes1.status).toBe(200);
      expect(concurrentRes2.status).toBe(200);
    } finally {
      releaseBarrier();
      executeSpy.mockRestore();
    }

    expect(enteredUpdates).toBe(2);
    expect(affectedCounts.sort((a, b) => a - b)).toEqual([0, 1]);

    const afterStaleRequest = await sessionRepo.findOneByOrFail({
      id: initialSession.id,
    });
    expect(afterStaleRequest.lastActivityAt.getTime()).toBeGreaterThan(
      staleActivityAt.getTime(),
    );
    expect(afterStaleRequest.expiresAt.getTime()).toBe(
      initialSession.expiresAt.getTime(),
    );

    // Exceeding 7-day idle timeout invalidates session even when expiresAt is still in the future
    const idleLastActivityAt = new Date(
      Date.now() - SESSION_IDLE_TIMEOUT_MS - 60_000,
    );
    const idleCreatedAt = new Date(idleLastActivityAt.getTime() - 60_000);
    await sessionRepo.update(
      { id: initialSession.id },
      { createdAt: idleCreatedAt, lastActivityAt: idleLastActivityAt },
    );

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401)
      .expect((res) => expect(res.body.code).toBe('UNAUTHORIZED'));

    // Exceeding 30-day absolute max lifetime invalidates session even when lastActivityAt is recent
    const expiredAt = new Date(Date.now() - 1_000);
    const expiredCreatedAt = new Date(
      expiredAt.getTime() - SESSION_MAX_LIFETIME_MS,
    );
    const recentActivityAt = new Date(Date.now() - 10_000);
    await sessionRepo.update(
      { id: initialSession.id },
      {
        createdAt: expiredCreatedAt,
        lastActivityAt: recentActivityAt,
        expiresAt: expiredAt,
      },
    );

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401)
      .expect((res) => expect(res.body.code).toBe('UNAUTHORIZED'));
  });

  it('logs out only the current session (HTTP 204), revoking its token while keeping other sessions active', async () => {
    const password = 'bezpieczne haslo wylogowania!';
    const user = await createActiveUser(
      'logout.user@example.test',
      password,
      UserRole.SUPERVISOR,
    );

    const session1 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password })
      .expect(200);

    const session2 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password })
      .expect(200);

    // Logout session 1 -> HTTP 204
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${session1.body.token}`)
      .expect(204);

    // Session 1 token is revoked immediately
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${session1.body.token}`)
      .expect(401);

    // Session 2 remains active
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${session2.body.token}`)
      .expect(200)
      .expect((res) => expect(res.body.role).toBe(UserRole.SUPERVISOR));
  });
});
