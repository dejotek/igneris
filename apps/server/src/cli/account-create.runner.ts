import { UserRole } from '@igneris/contracts';
import {
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@igneris/shared';
import { ApiException } from '../common/exceptions/api.exception.js';
import type { AuthService } from '../modules/auth/auth.service.js';
import type {
  CreateDepartmentInput,
  DepartmentSummary,
  DepartmentsService,
} from '../modules/departments/departments.service.js';
import type {
  AccountSummary,
  UsersService,
} from '../modules/users/users.service.js';

export class CliCancelledError extends Error {
  constructor() {
    super('Operacja została anulowana przez operatora.');
    this.name = 'CliCancelledError';
  }
}

export interface CliDatabaseTarget {
  host: string;
  port: number;
  database: string;
}

export interface AccountCreateCliIo {
  ask(prompt: string): Promise<string>;
  askHidden(prompt: string): Promise<string>;
  print(message: string): void;
  printError(message: string): void;
}

export interface AccountCreateCliDependencies {
  departmentsService: DepartmentsService;
  usersService: UsersService;
  authService: Pick<AuthService, 'issueAndSendEmailVerificationCode'>;
  databaseTarget: CliDatabaseTarget;
}

export type AccountCreateCliResult =
  | {
      status: 'created';
      department: DepartmentSummary;
      account: AccountSummary;
      verificationEmailSent: boolean;
    }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

const MAX_DEPARTMENT_FIELD_LENGTH = 255;

function isConfirmed(answer: string): boolean {
  const normalized = answer.trim().toLowerCase();

  return (
    normalized === 't' ||
    normalized === 'tak' ||
    normalized === 'y' ||
    normalized === 'yes'
  );
}

function parseUserRole(input: string): UserRole | null {
  const normalized = input.trim().toUpperCase();

  if (Object.values(UserRole).includes(normalized as UserRole)) {
    return normalized as UserRole;
  }

  return null;
}

async function promptNonEmptyDepartmentName(
  io: AccountCreateCliIo,
): Promise<string> {
  while (true) {
    const rawName = await io.ask('Nazwa jednostki: ');
    const name = rawName.trim();

    if (name.length > 0 && name.length <= MAX_DEPARTMENT_FIELD_LENGTH) {
      return name;
    }

    io.printError(
      `Nazwa jednostki nie może być pusta i może mieć maksymalnie ${MAX_DEPARTMENT_FIELD_LENGTH} znaków.`,
    );
  }
}

async function promptDepartmentAddress(
  io: AccountCreateCliIo,
): Promise<string | null> {
  while (true) {
    const rawAddress = await io.ask('Adres jednostki (opcjonalnie): ');
    const address = rawAddress.trim();

    if (address.length === 0) {
      return null;
    }

    if (address.length <= MAX_DEPARTMENT_FIELD_LENGTH) {
      return address;
    }

    io.printError(
      `Adres jednostki może mieć maksymalnie ${MAX_DEPARTMENT_FIELD_LENGTH} znaków.`,
    );
  }
}

async function promptEmail(io: AccountCreateCliIo): Promise<string> {
  while (true) {
    const rawEmail = await io.ask('Adres e-mail: ');
    const normalized = normalizeEmail(rawEmail);

    if (isValidEmail(normalized)) {
      return normalized;
    }

    io.printError('Nieprawidłowy adres e-mail. Spróbuj ponownie.');
  }
}

async function promptPassword(io: AccountCreateCliIo): Promise<string> {
  while (true) {
    const password = await io.askHidden(
      `Hasło (${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} znaków): `,
    );

    if (!isValidPassword(password)) {
      io.printError(
        `Hasło musi zawierać od ${PASSWORD_MIN_LENGTH} do ${PASSWORD_MAX_LENGTH} znaków Unicode.`,
      );
      continue;
    }

    const confirmation = await io.askHidden('Powtórz hasło: ');

    if (password !== confirmation) {
      io.printError('Hasła nie są identyczne. Spróbuj ponownie.');
      continue;
    }

    return password;
  }
}

async function promptRole(io: AccountCreateCliIo): Promise<UserRole> {
  while (true) {
    const rawRole = await io.ask('Rola (ADMIN / SUPERVISOR / MEMBER): ');
    const role = parseUserRole(rawRole);

    if (role) {
      return role;
    }

    io.printError(
      'Nieprawidłowa rola. Dozwolone wartości: ADMIN, SUPERVISOR, MEMBER.',
    );
  }
}

export async function runAccountCreateCli(
  dependencies: AccountCreateCliDependencies,
  io: AccountCreateCliIo,
): Promise<AccountCreateCliResult> {
  const { departmentsService, usersService, authService, databaseTarget } =
    dependencies;

  try {
    io.print('=== Igneris — tworzenie konta (CLI) ===');
    io.print(
      `Docelowa baza danych: ${databaseTarget.host}:${databaseTarget.port}/${databaseTarget.database}`,
    );

    const existingDepartments = await departmentsService.findAll();

    if (existingDepartments.length > 1) {
      const message = `W bazie danych istnieje wiele jednostek (${existingDepartments.length}). Wersja MVP obsługuje jedną jednostkę — przerwano operację.`;
      io.printError(message);

      return { status: 'error', message };
    }

    let existingDepartment: DepartmentSummary | null = null;
    let newDepartment: CreateDepartmentInput | null = null;

    if (existingDepartments.length === 1) {
      existingDepartment = existingDepartments[0];
      io.print(
        `Jednostka: ${existingDepartment.name}${existingDepartment.address ? ` (${existingDepartment.address})` : ''}`,
      );
    } else {
      io.print('Nie znaleziono żadnej jednostki w bazie danych.');
      const confirmCreateDepartment = await io.ask(
        'Czy utworzyć pierwszą jednostkę razem z kontem? [t/N]: ',
      );

      if (!isConfirmed(confirmCreateDepartment)) {
        io.print('Operacja została anulowana. Nie zapisano żadnych danych.');

        return { status: 'cancelled' };
      }

      const name = await promptNonEmptyDepartmentName(io);
      const address = await promptDepartmentAddress(io);
      newDepartment = { name, address };
    }

    const email = await promptEmail(io);
    const password = await promptPassword(io);
    const role = await promptRole(io);

    const departmentLabel = existingDepartment
      ? `${existingDepartment.name}${existingDepartment.address ? ` (${existingDepartment.address})` : ''}`
      : `${newDepartment!.name}${newDepartment!.address ? ` (${newDepartment!.address})` : ''} [nowa jednostka]`;

    io.print('');
    io.print('--- Podsumowanie przed zapisem ---');
    io.print(
      `Baza danych: ${databaseTarget.host}:${databaseTarget.port}/${databaseTarget.database}`,
    );
    io.print(`Jednostka:   ${departmentLabel}`);
    io.print(`E-mail:      ${email}`);
    io.print(`Rola:        ${role}`);
    io.print(
      'Stan konta:  PENDING (automatycznie zaakceptowane, wymaga potwierdzenia adresu e-mail)',
    );

    const confirmSave = await io.ask('Czy zapisać konto? [t/N]: ');

    if (!isConfirmed(confirmSave)) {
      io.print('Operacja została anulowana. Nie zapisano żadnych danych.');

      return { status: 'cancelled' };
    }

    const approvedAt = new Date();
    let savedDepartment: DepartmentSummary;
    let savedAccount: AccountSummary;

    if (newDepartment) {
      const result = await usersService.createDepartmentAndAccount({
        department: newDepartment,
        account: {
          email,
          password,
          role,
          approvedAt,
          approvedById: null,
        },
      });
      savedDepartment = result.department;
      savedAccount = result.account;
    } else {
      savedDepartment = existingDepartment!;
      savedAccount = await usersService.createAccount({
        departmentId: savedDepartment.id,
        email,
        password,
        role,
        approvedAt,
        approvedById: null,
      });
    }

    const delivery = await authService.issueAndSendEmailVerificationCode(
      savedAccount.id,
      savedAccount.email,
    );

    io.print('');
    io.print('Konto zostało pomyślnie utworzone.');
    io.print(`ID konta:    ${savedAccount.id}`);
    io.print(`Jednostka:   ${savedDepartment.name}`);
    io.print(`E-mail:      ${savedAccount.email}`);
    io.print(`Rola:        ${savedAccount.role}`);
    io.print(`Status:      ${savedAccount.status}`);

    if (delivery.sent) {
      io.print(
        'Kod potwierdzenia adresu e-mail został wysłany. Konto stanie się aktywne po potwierdzeniu adresu e-mail.',
      );
    } else {
      io.printError(
        'Uwaga: konto zostało zapisane, ale nie udało się wysłać wiadomości e-mail z kodem weryfikacyjnym. Kod można wysłać ponownie przez POST /api/v1/auth/resend-verification-code.',
      );
    }

    return {
      status: 'created',
      department: savedDepartment,
      account: savedAccount,
      verificationEmailSent: delivery.sent,
    };
  } catch (error) {
    if (error instanceof CliCancelledError) {
      io.print('');
      io.print('Operacja została anulowana. Nie zapisano żadnych danych.');

      return { status: 'cancelled' };
    }

    if (error instanceof ApiException) {
      const message = error.body.detail ?? error.body.title;
      io.printError(`Błąd: ${message}`);

      return { status: 'error', message };
    }

    const message = 'Wystąpił nieoczekiwany błąd podczas tworzenia konta.';
    io.printError(message);

    return { status: 'error', message };
  }
}
