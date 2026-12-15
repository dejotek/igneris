import 'reflect-metadata';
import { randomBytes } from 'node:crypto';
import { Controller, Get } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { ThrottlerModule, ThrottlerStorage } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserRole, UserStatus } from '@igneris/contracts';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppController } from '../src/app.controller.js';
import { AppService } from '../src/app.service.js';
import { configureApp } from '../src/config/configure-app.js';
import { createDatabaseOptions } from '../src/database/database.options.js';
import { CreateAuthModel1797258420228 } from '../src/database/migrations/1797258420228-CreateAuthModel.js';
import {
  JWT_AUDIENCE,
  JWT_ISSUER,
} from '../src/modules/auth/auth.constants.js';
import { AuthModule } from '../src/modules/auth/auth.module.js';
import { Roles } from '../src/modules/auth/decorators/roles.decorator.js';
import { RefreshToken } from '../src/modules/auth/entities/refresh-token.entity.js';
import { Session } from '../src/modules/auth/entities/session.entity.js';
import { JwtAuthGuard } from '../src/modules/auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/modules/auth/guards/roles.guard.js';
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

const TEST_JWT_SECRET = 'e2e_session_jwt_access_secret_min_32_bytes_value!';

describe('Auth login, JWT, sessions, refresh rotation, logout, and guards (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let jwtService: JwtService;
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
              JWT_ACCESS_SECRET: TEST_JWT_SECRET,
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
          migrations: [CreateAuthModel1797258420228],
          logging: false,
        }),
        DepartmentsModule,
        UsersModule,
        AuthModule,
      ],
      controllers: [AppController, ProtectedTestController],
      providers: [
        AppService,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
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
    jwtService = app.get(JwtService);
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
        refresh_tokens,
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

  it('logs in ACTIVE user, issues HS256 JWT (sub/sid only) and hashed refresh token, and protects non-ACTIVE accounts without leaking status on wrong password', async () => {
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
      .expect(200);

    expect(loginRes.body.expiresIn).toBe(900);
    expect(loginRes.body.refreshToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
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

    // Inspect JWT claims: sub, sid, iat, exp, iss, aud only — NO role/email/password
    const decoded = jwtService.verify<Record<string, unknown>>(
      loginRes.body.accessToken,
      { algorithms: ['HS256'], issuer: JWT_ISSUER, audience: JWT_AUDIENCE },
    );
    expect(decoded.sub).toBe(activeUser.id);
    expect(typeof decoded.sid).toBe('string');
    expect(decoded.role).toBeUndefined();
    expect(decoded.email).toBeUndefined();
    expect(decoded.passwordHash).toBeUndefined();

    // Refresh token stored only as SHA-256 hash, never raw
    const storedToken = await dataSource
      .getRepository(RefreshToken)
      .createQueryBuilder('token')
      .addSelect('token.tokenHash')
      .where('token.sessionId = :sessionId', { sessionId: decoded.sid })
      .getOneOrFail();
    expect(storedToken.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(storedToken.tokenHash).not.toBe(loginRes.body.refreshToken);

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

  it('enforces deny-by-default, public health access, JWT verification, live DB role/status checks, and 401 vs 403 distinction', async () => {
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

    const { accessToken } = loginRes.body as { accessToken: string };

    // Valid token -> GET /api/v1/auth/me returns exact 5 fields
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
      .expect({
        id: user.id,
        email: user.email,
        role: UserRole.MEMBER,
        status: UserStatus.ACTIVE,
        departmentId,
      });

    // Invalid signature, wrong algorithm, and expired JWT are rejected with 401
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .expect(401);

    const decoded = jwtService.decode(accessToken) as {
      sub: string;
      sid: string;
    };
    const expiredToken = await jwtService.signAsync(
      { sub: decoded.sub, sid: decoded.sid },
      {
        secret: TEST_JWT_SECRET,
        algorithm: 'HS256',
        expiresIn: -10,
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      },
    );
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);

    const wrongAlgToken = await jwtService.signAsync(
      { sub: decoded.sub, sid: decoded.sid },
      {
        secret: TEST_JWT_SECRET,
        algorithm: 'HS512',
        expiresIn: 900,
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      },
    );
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${wrongAlgToken}`)
      .expect(401);

    // RolesGuard returns 403 for MEMBER on ADMIN-only route, and reads updated role live from DB
    await request(app.getHttpServer())
      .get('/api/v1/__auth-test/admin-only')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403)
      .expect((res) => expect(res.body.code).toBe('FORBIDDEN'));

    await dataSource
      .getRepository(User)
      .update({ id: user.id }, { role: UserRole.ADMIN });

    await request(app.getHttpServer())
      .get('/api/v1/__auth-test/admin-only')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
      .expect({ scope: 'admin' });

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
      .expect((res) => expect(res.body.role).toBe(UserRole.ADMIN));

    // Blocking user in DB immediately invalidates active access token
    await dataSource
      .getRepository(User)
      .update({ id: user.id }, { status: UserStatus.BLOCKED });

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(401);
  });

  it('rotates refresh tokens atomically without extending session, revokes session on reuse, handles concurrent refresh, and rejects expired sessions', async () => {
    const password = 'bezpieczne haslo rotacji 2026!';
    const user = await createActiveUser(
      'refresh.user@example.test',
      password,
      UserRole.MEMBER,
    );

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password })
      .expect(200);

    const token1 = loginRes.body.refreshToken as string;
    const sessionBefore = await dataSource
      .getRepository(Session)
      .findOneByOrFail({ userId: user.id });

    // Unknown valid-format refresh token returns 401 without revoking existing session
    const unknownToken = randomBytes(32).toString('base64url');
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: unknownToken })
      .expect(401);

    expect(
      (
        await dataSource
          .getRepository(Session)
          .findOneByOrFail({ id: sessionBefore.id })
      ).revokedAt,
    ).toBeNull();

    // Valid rotation -> returns new pair, preserves used token in DB, does NOT extend expiresAt
    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: token1 })
      .expect(200);

    const token2 = refreshRes.body.refreshToken as string;
    const accessToken2 = refreshRes.body.accessToken as string;
    expect(token2).not.toBe(token1);
    expect(refreshRes.body.expiresIn).toBe(900);

    const sessionAfterRefresh = await dataSource
      .getRepository(Session)
      .findOneByOrFail({ id: sessionBefore.id });
    expect(sessionAfterRefresh.expiresAt.getTime()).toBe(
      sessionBefore.expiresAt.getTime(),
    );

    const storedTokens = await dataSource
      .getRepository(RefreshToken)
      .findBy({ sessionId: sessionBefore.id });
    expect(storedTokens).toHaveLength(2);
    expect(storedTokens.filter((t) => t.usedAt !== null)).toHaveLength(1);
    expect(storedTokens.filter((t) => t.usedAt === null)).toHaveLength(1);

    // Reusing already-used token1 -> HTTP 401 AND revokes entire session permanently
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: token1 })
      .expect(401);

    const revokedSession = await dataSource
      .getRepository(Session)
      .findOneByOrFail({ id: sessionBefore.id });
    expect(revokedSession.revokedAt).toBeInstanceOf(Date);

    // Both accessToken2 and token2 are now invalid
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken2}`)
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: token2 })
      .expect(401);

    // Concurrent refresh with the same valid token -> 1 succeeds, 1 fails with reuse revocation
    throttlerStorage.onApplicationShutdown?.();
    const login2 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password })
      .expect(200);

    const concurrentToken = login2.body.refreshToken as string;
    const [r1, r2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: concurrentToken }),
      request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: concurrentToken }),
    ]);

    expect([r1.status, r2.status].sort((a, b) => a - b)).toEqual([200, 401]);

    const concurrentSessionId = (
      jwtService.decode(login2.body.accessToken) as { sid: string }
    ).sid;
    const concurrentSession = await dataSource
      .getRepository(Session)
      .findOneByOrFail({ id: concurrentSessionId });
    expect(concurrentSession.revokedAt).toBeInstanceOf(Date);

    // Expired session rejects both access token and refresh token
    throttlerStorage.onApplicationShutdown?.();
    const login3 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password })
      .expect(200);

    const expiredSessionId = (
      jwtService.decode(login3.body.accessToken) as { sid: string }
    ).sid;
    const pastCreatedAt = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
    const pastExpiresAt = new Date(Date.now() - 1000);
    await dataSource
      .getRepository(Session)
      .update(
        { id: expiredSessionId },
        { createdAt: pastCreatedAt, expiresAt: pastExpiresAt },
      );

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login3.body.accessToken}`)
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: login3.body.refreshToken })
      .expect(401);
  });

  it('logs out only the current session (HTTP 204), revoking its access and refresh tokens while keeping other sessions active', async () => {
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
      .set('Authorization', `Bearer ${session1.body.accessToken}`)
      .expect(204);

    // Session 1 access token and refresh token are both revoked
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${session1.body.accessToken}`)
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: session1.body.refreshToken })
      .expect(401);

    // Session 2 remains active
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${session2.body.accessToken}`)
      .expect(200)
      .expect((res) => expect(res.body.role).toBe(UserRole.SUPERVISOR));
  });
});
