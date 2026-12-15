import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserRole, UserStatus } from '@igneris/contracts';
import {
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@igneris/shared';
import { DataSource, QueryFailedError } from 'typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { ApiException } from '../../common/exceptions/api.exception.js';
import { PasswordService } from '../auth/password.service.js';
import { DepartmentsService } from '../departments/departments.service.js';
import type {
  CreateDepartmentInput,
  DepartmentSummary,
} from '../departments/departments.service.js';
import { User } from './entities/user.entity.js';

export interface CreateAccountInput {
  departmentId: string;
  email: string;
  password: string;
  role?: UserRole;
  approvedAt?: Date | null;
  approvedById?: string | null;
}

export interface CreateDepartmentAndAccountInput {
  department: CreateDepartmentInput;
  account: Omit<CreateAccountInput, 'departmentId'>;
}

export interface AccountSummary {
  id: string;
  departmentId: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  emailVerifiedAt: Date | null;
  approvedAt: Date | null;
  approvedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function toAccountSummary(user: User): AccountSummary {
  return {
    id: user.id,
    departmentId: user.departmentId,
    email: user.email,
    role: user.role,
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt,
    approvedAt: user.approvedAt,
    approvedById: user.approvedById,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function isDuplicateEmailError(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }

  const driverError = (
    error as QueryFailedError & {
      driverError?: { code?: string; constraint?: string };
    }
  ).driverError;

  return (
    driverError?.code === '23505' &&
    driverError?.constraint === 'uq_users_email'
  );
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly passwordService: PasswordService,
    private readonly departmentsService: DepartmentsService,
  ) {}

  async createAccount(
    input: CreateAccountInput,
    manager?: EntityManager,
  ): Promise<AccountSummary> {
    const email = normalizeEmail(input.email);

    if (!isValidEmail(email)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_EMAIL',
        title: 'Błąd walidacji',
        detail: 'Nieprawidłowy adres e-mail.',
      });
    }

    if (!isValidPassword(input.password)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_PASSWORD',
        title: 'Błąd walidacji',
        detail: `Hasło musi zawierać od ${PASSWORD_MIN_LENGTH} do ${PASSWORD_MAX_LENGTH} znaków Unicode.`,
      });
    }

    const role = input.role ?? UserRole.MEMBER;

    if (!Object.values(UserRole).includes(role)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_ROLE',
        title: 'Błąd walidacji',
        detail: 'Nieprawidłowa rola użytkownika.',
      });
    }

    const passwordHash = await this.passwordService.hash(input.password);
    const repository = manager
      ? manager.getRepository(User)
      : this.userRepository;

    const user = repository.create({
      departmentId: input.departmentId,
      email,
      passwordHash,
      role,
      status: UserStatus.PENDING,
      emailVerifiedAt: null,
      approvedAt: input.approvedAt ?? null,
      approvedById: input.approvedById ?? null,
    });

    try {
      const saved = await repository.save(user);

      return toAccountSummary(saved);
    } catch (error) {
      if (isDuplicateEmailError(error)) {
        throw new ApiException(HttpStatus.CONFLICT, {
          code: 'EMAIL_ALREADY_EXISTS',
          title: 'Konflikt danych',
          detail: 'Konto z podanym adresem e-mail już istnieje.',
        });
      }

      throw error;
    }
  }

  async createDepartmentAndAccount(
    input: CreateDepartmentAndAccountInput,
  ): Promise<{ department: DepartmentSummary; account: AccountSummary }> {
    return this.dataSource.transaction(async (manager) => {
      const department = await this.departmentsService.create(
        input.department,
        manager,
      );
      const account = await this.createAccount(
        {
          ...input.account,
          departmentId: department.id,
        },
        manager,
      );

      return { department, account };
    });
  }
}
