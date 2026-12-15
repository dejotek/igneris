import 'reflect-metadata';
import { Logger as NestLogger } from '@nestjs/common';
import type { INestApplicationContext } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserRole, UserStatus } from '@igneris/contracts';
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
import {
  CliCancelledError,
  runAccountCreateCli,
} from '../src/cli/account-create.runner.js';
import type { AccountCreateCliIo } from '../src/cli/account-create.runner.js';
import { ApiException } from '../src/common/exceptions/api.exception.js';
import { createDatabaseOptions } from '../src/database/database.options.js';
import { CreateAuthModel1797258420228 } from '../src/database/migrations/1797258420228-CreateAuthModel.js';
import { SwitchToStatefulSessions1797350000000 } from '../src/database/migrations/1797350000000-SwitchToStatefulSessions.js';
import { AuthModule } from '../src/modules/auth/auth.module.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PasswordService } from '../src/modules/auth/password.service.js';
import { DepartmentsModule } from '../src/modules/departments/departments.module.js';
import { DepartmentsService } from '../src/modules/departments/departments.service.js';
import { Department } from '../src/modules/departments/entities/department.entity.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import type { SendEmailVerificationCodeInput } from '../src/modules/mail/mail.service.js';
import { User } from '../src/modules/users/entities/user.entity.js';
import { UsersModule } from '../src/modules/users/users.module.js';
import { UsersService } from '../src/modules/users/users.service.js';
import {
  assertConnectedToTestDatabase,
  getTestDatabaseEnvironment,
} from './test-database.helper.js';

interface ScriptedIo {
  io: AccountCreateCliIo;
  outputs: string[];
  errors: string[];
}

function createScriptedIo(
  visibleAnswers: Array<string | Error>,
  hiddenAnswers: Array<string | Error> = [],
): ScriptedIo {
  const outputs: string[] = [];
  const errors: string[] = [];
  const visibleQueue = [...visibleAnswers];
  const hiddenQueue = [...hiddenAnswers];

  const takeNext = (
    queue: Array<string | Error>,
    kind: string,
  ): Promise<string> => {
    const next = queue.shift();

    if (next === undefined) {
      return Promise.reject(
        new Error(`Unexpected ${kind} prompt with no scripted answer`),
      );
    }

    if (next instanceof Error) {
      return Promise.reject(next);
    }

    return Promise.resolve(next);
  };

  return {
    outputs,
    errors,
    io: {
      ask: () => takeNext(visibleQueue, 'visible'),
      askHidden: () => takeNext(hiddenQueue, 'hidden'),
      print: (message) => outputs.push(message),
      printError: (message) => errors.push(message),
    },
  };
}

describe('Account creation service and CLI (PostgreSQL integration)', () => {
  let app: INestApplicationContext;
  let dataSource: DataSource;
  let departmentsService: DepartmentsService;
  let usersService: UsersService;
  let authService: AuthService;
  let passwordService: PasswordService;
  const sentEmails: SendEmailVerificationCodeInput[] = [];
  let shouldFailSmtp = false;
  const testDbEnv = getTestDatabaseEnvironment();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              VERIFICATION_CODE_HMAC_SECRET:
                'test_verification_hmac_secret_min_32_bytes_value',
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
        AuthModule,
        DepartmentsModule,
        UsersModule,
      ],
    })
      .overrideProvider(MailService)
      .useValue({
        sendEmailVerificationCode: async (
          input: SendEmailVerificationCodeInput,
        ) => {
          if (shouldFailSmtp) {
            throw new Error('SMTP unavailable');
          }
          sentEmails.push(input);
        },
      })
      .compile();

    app = moduleRef;
    await app.init();

    dataSource = app.get(DataSource);
    departmentsService = app.get(DepartmentsService);
    usersService = app.get(UsersService);
    authService = app.get(AuthService);
    passwordService = app.get(PasswordService);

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
    await dataSource.query(`
      TRUNCATE TABLE
        verification_codes,
        sessions,
        users,
        departments
      CASCADE
    `);
  });

  it('creates accounts for every role (ADMIN, SUPERVISOR, MEMBER) with normalized email, valid hash, and no hash in returned summary', async () => {
    const department = await departmentsService.create({
      name: 'OSP Testowa',
      address: 'ul. Strazacka 1',
    });

    const roles = [UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.MEMBER];

    for (const role of roles) {
      const password = `  hasło dla ${role} 🔥 2026  `;
      const created = await usersService.createAccount({
        departmentId: department.id,
        email: `  ${role}.Account@Example.Test  `,
        password,
        role,
        approvedAt: new Date(),
        approvedById: null,
      });

      expect(created.email).toBe(`${role.toLowerCase()}.account@example.test`);
      expect(created.role).toBe(role);
      expect(created.status).toBe(UserStatus.PENDING);
      expect(created.emailVerifiedAt).toBeNull();
      expect(created.approvedAt).toBeInstanceOf(Date);
      expect(created.approvedById).toBeNull();
      expect('passwordHash' in created).toBe(false);

      const stored = await dataSource
        .getRepository(User)
        .createQueryBuilder('user')
        .addSelect('user.passwordHash')
        .where('user.id = :id', { id: created.id })
        .getOneOrFail();

      expect(stored.passwordHash).toMatch(
        /^\$argon2id\$v=19\$m=19456,t=2,p=1\$/,
      );
      expect(await passwordService.verify(stored.passwordHash, password)).toBe(
        true,
      );
      expect(
        await passwordService.verify(stored.passwordHash, password.trim()),
      ).toBe(false);
    }
  });

  it('prevents duplicate normalized emails both sequentially and concurrently without leaking hashes in TypeORM error logs', async () => {
    const loggerErrorSpy = vi
      .spyOn(NestLogger.prototype, 'error')
      .mockImplementation(() => undefined);

    try {
      const department = await departmentsService.create({
        name: 'OSP Duplikat',
      });

      const validPassword = 'bezpieczne haslo testowe 123';

      await usersService.createAccount({
        departmentId: department.id,
        email: 'Unique.User@Example.Test',
        password: validPassword,
        role: UserRole.MEMBER,
      });

      await expect(
        usersService.createAccount({
          departmentId: department.id,
          email: '  unique.user@example.test  ',
          password: validPassword,
          role: UserRole.MEMBER,
        }),
      ).rejects.toSatisfy(
        (error: unknown) =>
          error instanceof ApiException &&
          error.getStatus() === 409 &&
          error.body.code === 'EMAIL_ALREADY_EXISTS',
      );

      expect(loggerErrorSpy).toHaveBeenCalled();
      const loggedText = loggerErrorSpy.mock.calls
        .map((args) => args.map(String).join(' '))
        .join('\n');

      expect(loggedText).toContain('code=23505');
      expect(loggedText).toContain('constraint=uq_users_email');
      expect(loggedText).not.toContain(validPassword);
      expect(loggedText).not.toContain('$argon2id$');
      expect(loggedText).not.toContain('unique.user@example.test');

      const concurrentResults = await Promise.allSettled([
        usersService.createAccount({
          departmentId: department.id,
          email: 'Race.User@Example.Test',
          password: validPassword,
          role: UserRole.MEMBER,
        }),
        usersService.createAccount({
          departmentId: department.id,
          email: '  race.user@example.test ',
          password: validPassword,
          role: UserRole.MEMBER,
        }),
      ]);

      const fulfilled = concurrentResults.filter(
        (result) => result.status === 'fulfilled',
      );
      const rejected = concurrentResults.filter(
        (result) => result.status === 'rejected',
      );

      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason).toBeInstanceOf(ApiException);
      expect((rejected[0].reason as ApiException).body.code).toBe(
        'EMAIL_ALREADY_EXISTS',
      );
    } finally {
      loggerErrorSpy.mockRestore();
    }
  });

  it('rolls back department creation atomically when account creation fails', async () => {
    await expect(
      usersService.createDepartmentAndAccount({
        department: {
          name: 'OSP Wycofana',
          address: 'ul. Testowa 2',
        },
        account: {
          email: 'operator@example.test',
          password: 'too-short',
          role: UserRole.ADMIN,
          approvedAt: new Date(),
          approvedById: null,
        },
      }),
    ).rejects.toBeInstanceOf(ApiException);

    const departmentsCount = await dataSource.getRepository(Department).count();
    const usersCount = await dataSource.getRepository(User).count();

    expect(departmentsCount).toBe(0);
    expect(usersCount).toBe(0);
  });

  it('creates first department and account atomically via CLI with proper state and no credential leakage', async () => {
    const rawPassword = '  tajne hasło operatora 🔥 2026  ';
    const scripted = createScriptedIo(
      [
        't',
        'OSP Pierwsza',
        'ul. Remizowa 10',
        '  Admin.First@Example.Test  ',
        'admin',
        't',
      ],
      [rawPassword, rawPassword],
    );

    const result = await runAccountCreateCli(
      {
        departmentsService,
        usersService,
        authService,
        databaseTarget: {
          host: testDbEnv.DATABASE_HOST,
          port: testDbEnv.DATABASE_PORT,
          database: testDbEnv.DATABASE_NAME,
        },
      },
      scripted.io,
    );

    expect(result.status).toBe('created');
    if (result.status !== 'created') {
      return;
    }

    expect(result.verificationEmailSent).toBe(true);
    expect(result.department.name).toBe('OSP Pierwsza');
    expect(result.department.address).toBe('ul. Remizowa 10');
    expect(result.account.email).toBe('admin.first@example.test');
    expect(result.account.role).toBe(UserRole.ADMIN);
    expect(result.account.status).toBe(UserStatus.PENDING);
    expect(result.account.approvedAt).toBeInstanceOf(Date);
    expect(result.account.approvedById).toBeNull();
    expect(result.account.emailVerifiedAt).toBeNull();
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0].to).toBe('admin.first@example.test');
    expect(sentEmails[0].code).toMatch(/^\d{6}$/);

    const storedUser = await dataSource
      .getRepository(User)
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :id', { id: result.account.id })
      .getOneOrFail();

    expect(
      await passwordService.verify(storedUser.passwordHash, rawPassword),
    ).toBe(true);

    const allMessages = [...scripted.outputs, ...scripted.errors].join('\n');
    expect(allMessages).toContain(
      `${testDbEnv.DATABASE_HOST}:${testDbEnv.DATABASE_PORT}/${testDbEnv.DATABASE_NAME}`,
    );
    expect(allMessages).not.toContain(sentEmails[0].code);
    expect(allMessages).not.toContain(rawPassword);
    expect(allMessages).not.toContain(rawPassword.trim());
    expect(allMessages).not.toContain(storedUser.passwordHash);
    expect(allMessages).not.toContain('$argon2id$');
    expect(allMessages).not.toContain(testDbEnv.DATABASE_PASSWORD);
    expect(allMessages).not.toContain(`user=${testDbEnv.DATABASE_USER}`);
  });

  it('preserves account created via CLI when SMTP fails and informs operator without showing code', async () => {
    await departmentsService.create({ name: 'OSP SMTP Fail' });
    shouldFailSmtp = true;

    const password = 'bezpieczne haslo operatora 12345';
    const scripted = createScriptedIo(
      ['smtp-fail@example.test', 'ADMIN', 't'],
      [password, password],
    );

    const result = await runAccountCreateCli(
      {
        departmentsService,
        usersService,
        authService,
        databaseTarget: {
          host: testDbEnv.DATABASE_HOST,
          port: testDbEnv.DATABASE_PORT,
          database: testDbEnv.DATABASE_NAME,
        },
      },
      scripted.io,
    );

    expect(result.status).toBe('created');
    if (result.status !== 'created') {
      return;
    }

    expect(result.verificationEmailSent).toBe(false);
    expect(
      await dataSource
        .getRepository(User)
        .findOneBy({ email: 'smtp-fail@example.test' }),
    ).not.toBeNull();
    expect(scripted.errors.join('\n')).toContain('resend-verification-code');
  });

  it('uses existing single department via CLI and refuses operation when multiple departments exist', async () => {
    await departmentsService.create({ name: 'OSP Jedyna' });

    const password = 'hasło opiekuna testowe 2026!';
    const singleDeptScript = createScriptedIo(
      ['supervisor@example.test', 'SUPERVISOR', 't'],
      [password, password],
    );

    const createdResult = await runAccountCreateCli(
      {
        departmentsService,
        usersService,
        authService,
        databaseTarget: {
          host: testDbEnv.DATABASE_HOST,
          port: testDbEnv.DATABASE_PORT,
          database: testDbEnv.DATABASE_NAME,
        },
      },
      singleDeptScript.io,
    );

    expect(createdResult.status).toBe('created');
    if (createdResult.status === 'created') {
      expect(createdResult.account.role).toBe(UserRole.SUPERVISOR);
      expect(createdResult.account.status).toBe(UserStatus.PENDING);
    }

    await departmentsService.create({ name: 'OSP Druga' });

    const multiDeptScript = createScriptedIo([], []);
    const multiDeptResult = await runAccountCreateCli(
      {
        departmentsService,
        usersService,
        authService,
        databaseTarget: {
          host: testDbEnv.DATABASE_HOST,
          port: testDbEnv.DATABASE_PORT,
          database: testDbEnv.DATABASE_NAME,
        },
      },
      multiDeptScript.io,
    );

    expect(multiDeptResult.status).toBe('error');
    expect(multiDeptScript.errors.join('\n')).toContain('wiele jednostek');
  });

  it('cancels CLI operation without writing department or account', async () => {
    const cancelAtSummary = createScriptedIo(
      ['t', 'OSP Anulowana', '', 'cancelled@example.test', 'MEMBER', 'n'],
      ['haslo do anulowania 12345', 'haslo do anulowania 12345'],
    );

    const summaryResult = await runAccountCreateCli(
      {
        departmentsService,
        usersService,
        authService,
        databaseTarget: {
          host: testDbEnv.DATABASE_HOST,
          port: testDbEnv.DATABASE_PORT,
          database: testDbEnv.DATABASE_NAME,
        },
      },
      cancelAtSummary.io,
    );

    expect(summaryResult.status).toBe('cancelled');
    expect(await dataSource.getRepository(Department).count()).toBe(0);
    expect(await dataSource.getRepository(User).count()).toBe(0);

    const cancelByCtrlC = createScriptedIo(
      ['t', 'OSP Przerwana', '', 'ctrlc@example.test'],
      [new CliCancelledError()],
    );

    const ctrlCResult = await runAccountCreateCli(
      {
        departmentsService,
        usersService,
        authService,
        databaseTarget: {
          host: testDbEnv.DATABASE_HOST,
          port: testDbEnv.DATABASE_PORT,
          database: testDbEnv.DATABASE_NAME,
        },
      },
      cancelByCtrlC.io,
    );

    expect(ctrlCResult.status).toBe('cancelled');
    expect(await dataSource.getRepository(Department).count()).toBe(0);
    expect(await dataSource.getRepository(User).count()).toBe(0);
  });
});
