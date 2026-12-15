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
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { configureApp } from '../src/config/configure-app.js';
import { createDatabaseOptions } from '../src/database/database.options.js';
import { CreateAuthModel1797258420228 } from '../src/database/migrations/1797258420228-CreateAuthModel.js';
import { AuthModule } from '../src/modules/auth/auth.module.js';
import { VerificationCode } from '../src/modules/auth/entities/verification-code.entity.js';
import { JwtAuthGuard } from '../src/modules/auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/modules/auth/guards/roles.guard.js';
import { DepartmentsModule } from '../src/modules/departments/departments.module.js';
import { DepartmentsService } from '../src/modules/departments/departments.service.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import type { SendPasswordResetCodeInput } from '../src/modules/mail/mail.service.js';
import { User } from '../src/modules/users/entities/user.entity.js';
import { UsersModule } from '../src/modules/users/users.module.js';
import { UsersService } from '../src/modules/users/users.service.js';
import {
  assertConnectedToTestDatabase,
  getTestDatabaseEnvironment,
} from './test-database.helper.js';

const PASSWORD = 'bezpieczne haslo administracji 26';
const NON_EXISTENT_UUID = '00000000-0000-4000-8000-000000000099';

describe('Users administration endpoints (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let departmentsService: DepartmentsService;
  let usersService: UsersService;
  let throttlerStorage: ThrottlerStorage & {
    onApplicationShutdown?: () => void;
  };
  let deptAId: string;
  let deptBId: string;
  const resetEmails: SendPasswordResetCodeInput[] = [];

  async function createUserInDepartment(params: {
    departmentId: string;
    email: string;
    role?: UserRole;
    status?: UserStatus;
    emailVerifiedAt?: Date | null;
    approvedAt?: Date | null;
    approvedById?: string | null;
  }): Promise<User> {
    const created = await usersService.createAccount({
      departmentId: params.departmentId,
      email: params.email,
      password: PASSWORD,
      role: params.role ?? UserRole.MEMBER,
      approvedAt: params.approvedAt ?? null,
      approvedById: params.approvedById ?? null,
    });

    if (
      params.status !== undefined ||
      params.emailVerifiedAt !== undefined ||
      params.approvedAt !== undefined
    ) {
      await dataSource.getRepository(User).update(
        { id: created.id },
        {
          status: params.status ?? UserStatus.PENDING,
          emailVerifiedAt: params.emailVerifiedAt ?? null,
          approvedAt: params.approvedAt ?? null,
          approvedById: params.approvedById ?? null,
        },
      );
    }

    return dataSource.getRepository(User).findOneByOrFail({ id: created.id });
  }

  async function loginAs(
    email: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    throttlerStorage.onApplicationShutdown?.();
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);

    return {
      accessToken: res.body.accessToken as string,
      refreshToken: res.body.refreshToken as string,
    };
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
                'e2e_users_admin_jwt_secret_at_least_32_bytes_val!',
              VERIFICATION_CODE_HMAC_SECRET:
                'e2e_users_admin_hmac_secret_min_32_bytes_distinct',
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
        sendEmailVerificationCode: async () => undefined,
        sendPasswordResetCode: async (input: SendPasswordResetCodeInput) => {
          resetEmails.push(input);
        },
        sendPasswordChangedNotification: async () => undefined,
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
    resetEmails.length = 0;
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

    const deptA = await departmentsService.create({ name: 'OSP Jednostka A' });
    const deptB = await departmentsService.create({ name: 'OSP Jednostka B' });
    deptAId = deptA.id;
    deptBId = deptB.id;
  });

  it('restricts access to ADMIN only, isolates departments, filters pending applications accurately, and hides credentials', async () => {
    const now = new Date();
    const adminA = await createUserInDepartment({
      departmentId: deptAId,
      email: 'admin.a@example.test',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
      approvedAt: now,
    });
    const supervisorA = await createUserInDepartment({
      departmentId: deptAId,
      email: 'supervisor.a@example.test',
      role: UserRole.SUPERVISOR,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
      approvedAt: now,
      approvedById: adminA.id,
    });
    const memberA = await createUserInDepartment({
      departmentId: deptAId,
      email: 'member.a@example.test',
      role: UserRole.MEMBER,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
      approvedAt: now,
      approvedById: adminA.id,
    });

    const verifiedPendingA = await createUserInDepartment({
      departmentId: deptAId,
      email: 'verified.pending.a@example.test',
      status: UserStatus.PENDING,
      emailVerifiedAt: now,
      approvedAt: null,
    });
    await createUserInDepartment({
      departmentId: deptAId,
      email: 'unverified.pending.a@example.test',
      status: UserStatus.PENDING,
      emailVerifiedAt: null,
      approvedAt: null,
    });
    await createUserInDepartment({
      departmentId: deptAId,
      email: 'cli.preapproved.a@example.test',
      status: UserStatus.PENDING,
      emailVerifiedAt: null,
      approvedAt: now,
    });

    const activeB = await createUserInDepartment({
      departmentId: deptBId,
      email: 'active.b@example.test',
      role: UserRole.MEMBER,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
      approvedAt: now,
    });
    const pendingB = await createUserInDepartment({
      departmentId: deptBId,
      email: 'pending.b@example.test',
      status: UserStatus.PENDING,
      emailVerifiedAt: now,
      approvedAt: null,
    });

    await request(app.getHttpServer()).get('/api/v1/users').expect(401);
    await request(app.getHttpServer()).get('/api/v1/users/pending').expect(401);

    const memberSession = await loginAs(memberA.email);
    const supervisorSession = await loginAs(supervisorA.email);

    for (const token of [
      memberSession.accessToken,
      supervisorSession.accessToken,
    ]) {
      await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);
      await request(app.getHttpServer())
        .get('/api/v1/users/pending')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);
      await request(app.getHttpServer())
        .post(`/api/v1/users/${verifiedPendingA.id}/approve`)
        .set('Authorization', `Bearer ${token}`)
        .expect(403);
    }

    const adminSession = await loginAs(adminA.email);

    const usersRes = await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(200);

    expect(usersRes.body.map((item: { email: string }) => item.email)).toEqual([
      'admin.a@example.test',
      'supervisor.a@example.test',
      'member.a@example.test',
    ]);

    for (const item of usersRes.body as Array<Record<string, unknown>>) {
      expect(Object.keys(item).sort()).toEqual([
        'approvedAt',
        'approvedById',
        'createdAt',
        'email',
        'emailVerifiedAt',
        'id',
        'role',
        'status',
      ]);
      expect(item.passwordHash).toBeUndefined();
    }

    const pendingRes = await request(app.getHttpServer())
      .get('/api/v1/users/pending')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(200);

    expect(
      pendingRes.body.map((item: { email: string }) => item.email),
    ).toEqual(['verified.pending.a@example.test']);

    await request(app.getHttpServer())
      .post(`/api/v1/users/${pendingB.id}/approve`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .post(`/api/v1/users/${activeB.id}/block`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/api/v1/users/${activeB.id}/role`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({ role: UserRole.ADMIN })
      .expect(404);

    await request(app.getHttpServer())
      .post('/api/v1/users/not-a-uuid/approve')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/)
      .expect((res) => expect(res.body.code).toBe('VALIDATION_ERROR'));

    await request(app.getHttpServer())
      .post(`/api/v1/users/${NON_EXISTENT_UUID}/approve`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(404);
  });

  it('approves and rejects verified applications while rejecting invalid transitions', async () => {
    const now = new Date();
    const admin = await createUserInDepartment({
      departmentId: deptAId,
      email: 'admin.review@example.test',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
      approvedAt: now,
    });
    const toApprove = await createUserInDepartment({
      departmentId: deptAId,
      email: 'to.approve@example.test',
      status: UserStatus.PENDING,
      emailVerifiedAt: now,
      approvedAt: null,
    });
    const toReject = await createUserInDepartment({
      departmentId: deptAId,
      email: 'to.reject@example.test',
      status: UserStatus.PENDING,
      emailVerifiedAt: now,
      approvedAt: null,
    });
    const unverified = await createUserInDepartment({
      departmentId: deptAId,
      email: 'unverified@example.test',
      status: UserStatus.PENDING,
      emailVerifiedAt: null,
      approvedAt: null,
    });
    const cliPreApproved = await createUserInDepartment({
      departmentId: deptAId,
      email: 'cli.unverified@example.test',
      status: UserStatus.PENDING,
      emailVerifiedAt: null,
      approvedAt: now,
    });

    const adminSession = await loginAs(admin.email);

    await request(app.getHttpServer())
      .post(`/api/v1/users/${unverified.id}/approve`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(409);
    await request(app.getHttpServer())
      .post(`/api/v1/users/${cliPreApproved.id}/approve`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(409);
    await request(app.getHttpServer())
      .post(`/api/v1/users/${unverified.id}/reject`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(409);

    await request(app.getHttpServer())
      .post(`/api/v1/users/${toApprove.id}/approve`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(204);

    const approvedUser = await dataSource
      .getRepository(User)
      .findOneByOrFail({ id: toApprove.id });
    expect(approvedUser.status).toBe(UserStatus.ACTIVE);
    expect(approvedUser.role).toBe(UserRole.MEMBER);
    expect(approvedUser.approvedAt).toBeInstanceOf(Date);
    expect(approvedUser.approvedById).toBe(admin.id);

    await request(app.getHttpServer())
      .post(`/api/v1/users/${toApprove.id}/approve`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(409);
    await request(app.getHttpServer())
      .post(`/api/v1/users/${toApprove.id}/reject`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(409);

    await loginAs(toApprove.email);

    await request(app.getHttpServer())
      .post(`/api/v1/users/${toReject.id}/reject`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(204);

    const rejectedUser = await dataSource
      .getRepository(User)
      .findOneByOrFail({ id: toReject.id });
    expect(rejectedUser.status).toBe(UserStatus.REJECTED);

    await request(app.getHttpServer())
      .post(`/api/v1/users/${toReject.id}/approve`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(409);
    await request(app.getHttpServer())
      .post(`/api/v1/users/${toReject.id}/unblock`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(409);
  });

  it('blocks user (revoking sessions and reset codes), unblocks without restoring old sessions, and forbids self-block', async () => {
    const now = new Date();
    const admin = await createUserInDepartment({
      departmentId: deptAId,
      email: 'admin.block@example.test',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
      approvedAt: now,
    });
    const member = await createUserInDepartment({
      departmentId: deptAId,
      email: 'member.block@example.test',
      role: UserRole.MEMBER,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
      approvedAt: now,
      approvedById: admin.id,
    });

    const adminSession = await loginAs(admin.email);
    const memberSession = await loginAs(member.email);

    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: member.email })
      .expect(202);
    expect(resetEmails).toHaveLength(1);

    await request(app.getHttpServer())
      .post(`/api/v1/users/${admin.id}/block`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(409)
      .expect((res) => expect(res.body.code).toBe('CANNOT_BLOCK_OWN_ACCOUNT'));

    await request(app.getHttpServer())
      .post(`/api/v1/users/${member.id}/block`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(204);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${memberSession.accessToken}`)
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: memberSession.refreshToken })
      .expect(401);

    const activeResetCodes = await dataSource
      .getRepository(VerificationCode)
      .createQueryBuilder('code')
      .where('code.userId = :userId', { userId: member.id })
      .andWhere('code.purpose = :purpose', {
        purpose: VerificationCodePurpose.PASSWORD_RESET,
      })
      .andWhere('code.usedAt IS NULL')
      .getCount();
    expect(activeResetCodes).toBe(0);

    await request(app.getHttpServer())
      .post(`/api/v1/users/${member.id}/unblock`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(204);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${memberSession.accessToken}`)
      .expect(401);

    const newMemberSession = await loginAs(member.email);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${newMemberSession.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/users/${member.id}/unblock`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(409);
  });

  it('changes role for ACTIVE users, enforces RolesGuard, forbids self-demotion, and protects the last active ADMIN under concurrency', async () => {
    const now = new Date();
    const admin1 = await createUserInDepartment({
      departmentId: deptAId,
      email: 'admin1.role@example.test',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
      approvedAt: now,
    });
    const member = await createUserInDepartment({
      departmentId: deptAId,
      email: 'member.role@example.test',
      role: UserRole.MEMBER,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
      approvedAt: now,
      approvedById: admin1.id,
    });
    const blockedUser = await createUserInDepartment({
      departmentId: deptAId,
      email: 'blocked.role@example.test',
      role: UserRole.MEMBER,
      status: UserStatus.BLOCKED,
      emailVerifiedAt: now,
      approvedAt: now,
      approvedById: admin1.id,
    });

    const admin1Session = await loginAs(admin1.email);
    const oldMemberSession = await loginAs(member.email);

    await request(app.getHttpServer())
      .patch(`/api/v1/users/${admin1.id}/role`)
      .set('Authorization', `Bearer ${admin1Session.accessToken}`)
      .send({ role: UserRole.MEMBER })
      .expect(409)
      .expect((res) => expect(res.body.code).toBe('CANNOT_CHANGE_OWN_ROLE'));

    await request(app.getHttpServer())
      .patch(`/api/v1/users/${blockedUser.id}/role`)
      .set('Authorization', `Bearer ${admin1Session.accessToken}`)
      .send({ role: UserRole.SUPERVISOR })
      .expect(409);

    await request(app.getHttpServer())
      .patch(`/api/v1/users/${member.id}/role`)
      .set('Authorization', `Bearer ${admin1Session.accessToken}`)
      .send({ role: 'SUPERADMIN' })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/users/${member.id}/role`)
      .set('Authorization', `Bearer ${admin1Session.accessToken}`)
      .send({ role: UserRole.ADMIN })
      .expect(204);

    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${oldMemberSession.accessToken}`)
      .expect(401);

    const admin2Session = await loginAs(member.email);
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${admin2Session.accessToken}`)
      .expect(200);

    const [res1, res2] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/v1/users/${member.id}/block`)
        .set('Authorization', `Bearer ${admin1Session.accessToken}`),
      request(app.getHttpServer())
        .patch(`/api/v1/users/${admin1.id}/role`)
        .set('Authorization', `Bearer ${admin2Session.accessToken}`)
        .send({ role: UserRole.MEMBER }),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses[0]).toBe(204);
    expect([403, 409]).toContain(statuses[1]);

    const survivingAdmins = await dataSource.getRepository(User).count({
      where: {
        departmentId: deptAId,
        status: UserStatus.ACTIVE,
        role: UserRole.ADMIN,
      },
    });
    expect(survivingAdmins).toBe(1);
  });
});
