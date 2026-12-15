import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  UserRole,
  UserStatus,
  VerificationCodePurpose,
} from '@igneris/contracts';
import type { UserListItemResponse } from '@igneris/contracts';
import {
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@igneris/shared';
import { DataSource, IsNull, Not, QueryFailedError } from 'typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { ApiException } from '../../common/exceptions/api.exception.js';
import { Session } from '../auth/entities/session.entity.js';
import { VerificationCode } from '../auth/entities/verification-code.entity.js';
import { PasswordService } from '../auth/password.service.js';
import { DepartmentsService } from '../departments/departments.service.js';
import type {
  CreateDepartmentInput,
  DepartmentSummary,
} from '../departments/departments.service.js';
import { Department } from '../departments/entities/department.entity.js';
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

export interface AdminActorContext {
  id: string;
  departmentId: string;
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

function toUserListItemResponse(user: User): UserListItemResponse {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt
      ? user.emailVerifiedAt.toISOString()
      : null,
    approvedAt: user.approvedAt ? user.approvedAt.toISOString() : null,
    approvedById: user.approvedById,
    createdAt: user.createdAt.toISOString(),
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

  async findManagedUsers(
    departmentId: string,
  ): Promise<UserListItemResponse[]> {
    const users = await this.userRepository.find({
      where: {
        departmentId,
        status: Not(UserStatus.PENDING),
      },
      order: {
        createdAt: 'ASC',
        id: 'ASC',
      },
    });

    return users.map(toUserListItemResponse);
  }

  async findPendingApplications(
    departmentId: string,
  ): Promise<UserListItemResponse[]> {
    const users = await this.userRepository.find({
      where: {
        departmentId,
        status: UserStatus.PENDING,
        emailVerifiedAt: Not(IsNull()),
        approvedAt: IsNull(),
      },
      order: {
        createdAt: 'ASC',
        id: 'ASC',
      },
    });

    return users.map(toUserListItemResponse);
  }

  async approvePendingUser(
    actor: AdminActorContext,
    targetUserId: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.lockDepartmentAndVerifyAdmin(manager, actor);
      const target = await this.lockTargetUserInDepartment(
        manager,
        targetUserId,
        actor.departmentId,
      );

      if (
        target.status !== UserStatus.PENDING ||
        target.emailVerifiedAt === null ||
        target.approvedAt !== null ||
        target.id === actor.id
      ) {
        throw new ApiException(HttpStatus.CONFLICT, {
          code: 'INVALID_ACCOUNT_STATUS_TRANSITION',
          title: 'Konflikt stanu konta',
          detail:
            'Można zaakceptować wyłącznie potwierdzone zgłoszenie oczekujące na akceptację.',
        });
      }

      const now = new Date();
      await manager.getRepository(User).update(
        { id: target.id },
        {
          status: UserStatus.ACTIVE,
          approvedAt: now,
          approvedById: actor.id,
        },
      );
    });
  }

  async rejectPendingUser(
    actor: AdminActorContext,
    targetUserId: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.lockDepartmentAndVerifyAdmin(manager, actor);
      const target = await this.lockTargetUserInDepartment(
        manager,
        targetUserId,
        actor.departmentId,
      );

      if (
        target.status !== UserStatus.PENDING ||
        target.emailVerifiedAt === null ||
        target.approvedAt !== null
      ) {
        throw new ApiException(HttpStatus.CONFLICT, {
          code: 'INVALID_ACCOUNT_STATUS_TRANSITION',
          title: 'Konflikt stanu konta',
          detail:
            'Można odrzucić wyłącznie potwierdzone zgłoszenie oczekujące na akceptację.',
        });
      }

      const now = new Date();
      await manager
        .getRepository(User)
        .update({ id: target.id }, { status: UserStatus.REJECTED });

      await this.invalidateUnusedPasswordResetCodes(manager, target.id, now);
    });
  }

  async blockUser(
    actor: AdminActorContext,
    targetUserId: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.lockDepartmentAndVerifyAdmin(manager, actor);
      const target = await this.lockTargetUserInDepartment(
        manager,
        targetUserId,
        actor.departmentId,
      );

      if (target.id === actor.id) {
        throw new ApiException(HttpStatus.CONFLICT, {
          code: 'CANNOT_BLOCK_OWN_ACCOUNT',
          title: 'Niedozwolona operacja',
          detail: 'Administrator nie może zablokować własnego konta.',
        });
      }

      if (target.status !== UserStatus.ACTIVE) {
        throw new ApiException(HttpStatus.CONFLICT, {
          code: 'INVALID_ACCOUNT_STATUS_TRANSITION',
          title: 'Konflikt stanu konta',
          detail: 'Zablokować można wyłącznie aktywne konto.',
        });
      }

      if (target.role === UserRole.ADMIN) {
        await this.assertAnotherActiveAdminExists(manager, actor.departmentId);
      }

      const now = new Date();
      await manager
        .getRepository(User)
        .update({ id: target.id }, { status: UserStatus.BLOCKED });

      await this.revokeActiveSessions(manager, target.id, now);
      await this.invalidateUnusedPasswordResetCodes(manager, target.id, now);
    });
  }

  async unblockUser(
    actor: AdminActorContext,
    targetUserId: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.lockDepartmentAndVerifyAdmin(manager, actor);
      const target = await this.lockTargetUserInDepartment(
        manager,
        targetUserId,
        actor.departmentId,
      );

      if (
        target.status !== UserStatus.BLOCKED ||
        target.emailVerifiedAt === null ||
        target.approvedAt === null
      ) {
        throw new ApiException(HttpStatus.CONFLICT, {
          code: 'INVALID_ACCOUNT_STATUS_TRANSITION',
          title: 'Konflikt stanu konta',
          detail:
            'Odblokować można wyłącznie zablokowane, wcześniej zaakceptowane konto.',
        });
      }

      await manager
        .getRepository(User)
        .update({ id: target.id }, { status: UserStatus.ACTIVE });
    });
  }

  async updateUserRole(
    actor: AdminActorContext,
    targetUserId: string,
    newRole: UserRole,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.lockDepartmentAndVerifyAdmin(manager, actor);
      const target = await this.lockTargetUserInDepartment(
        manager,
        targetUserId,
        actor.departmentId,
      );

      if (target.status !== UserStatus.ACTIVE) {
        throw new ApiException(HttpStatus.CONFLICT, {
          code: 'INVALID_ACCOUNT_STATUS_TRANSITION',
          title: 'Konflikt stanu konta',
          detail: 'Zmiana roli jest możliwa wyłącznie dla aktywnych kont.',
        });
      }

      if (target.id === actor.id && newRole !== target.role) {
        throw new ApiException(HttpStatus.CONFLICT, {
          code: 'CANNOT_CHANGE_OWN_ROLE',
          title: 'Niedozwolona operacja',
          detail: 'Administrator nie może zmienić własnej roli.',
        });
      }

      if (target.role === newRole) {
        return;
      }

      if (target.role === UserRole.ADMIN) {
        await this.assertAnotherActiveAdminExists(manager, actor.departmentId);
      }

      const now = new Date();
      await manager
        .getRepository(User)
        .update({ id: target.id }, { role: newRole });

      await this.revokeActiveSessions(manager, target.id, now);
    });
  }

  private async lockDepartmentAndVerifyAdmin(
    manager: EntityManager,
    actor: AdminActorContext,
  ): Promise<void> {
    // Lock Department first to serialize administrative mutations within the
    // department (such as last-admin checks) without deadlocking with user/session locks.
    await manager
      .getRepository(Department)
      .createQueryBuilder('department')
      .setLock('pessimistic_write')
      .where('department.id = :departmentId', {
        departmentId: actor.departmentId,
      })
      .getOne();

    const admin = await manager
      .getRepository(User)
      .findOne({ where: { id: actor.id, departmentId: actor.departmentId } });

    if (
      !admin ||
      admin.status !== UserStatus.ACTIVE ||
      admin.role !== UserRole.ADMIN
    ) {
      throw new ApiException(HttpStatus.FORBIDDEN, {
        code: 'FORBIDDEN',
        title: 'Brak uprawnień',
        detail: 'Nie masz uprawnień do wykonania tej operacji.',
      });
    }
  }

  private async lockTargetUserInDepartment(
    manager: EntityManager,
    targetUserId: string,
    departmentId: string,
  ): Promise<User> {
    const target = await manager
      .getRepository(User)
      .createQueryBuilder('user')
      .setLock('pessimistic_write')
      .where('user.id = :userId', { userId: targetUserId })
      .andWhere('user.departmentId = :departmentId', { departmentId })
      .getOne();

    if (!target) {
      throw new ApiException(HttpStatus.NOT_FOUND, {
        code: 'USER_NOT_FOUND',
        title: 'Nie znaleziono konta',
        detail: 'Nie znaleziono konta użytkownika w Twojej jednostce.',
      });
    }

    return target;
  }

  private async assertAnotherActiveAdminExists(
    manager: EntityManager,
    departmentId: string,
  ): Promise<void> {
    const activeAdminsCount = await manager.getRepository(User).count({
      where: {
        departmentId,
        status: UserStatus.ACTIVE,
        role: UserRole.ADMIN,
      },
    });

    if (activeAdminsCount <= 1) {
      throw new ApiException(HttpStatus.CONFLICT, {
        code: 'LAST_ADMIN_PROTECTED',
        title: 'Ochrona ostatniego administratora',
        detail:
          'Jednostka musi posiadać co najmniej jednego aktywnego administratora.',
      });
    }
  }

  private async revokeActiveSessions(
    manager: EntityManager,
    userId: string,
    now: Date,
  ): Promise<void> {
    await manager
      .getRepository(Session)
      .createQueryBuilder()
      .update(Session)
      .set({ revokedAt: now })
      .where('user_id = :userId', { userId })
      .andWhere('revoked_at IS NULL')
      .execute();
  }

  private async invalidateUnusedPasswordResetCodes(
    manager: EntityManager,
    userId: string,
    now: Date,
  ): Promise<void> {
    await manager
      .getRepository(VerificationCode)
      .createQueryBuilder()
      .update(VerificationCode)
      .set({ usedAt: now })
      .where('user_id = :userId', { userId })
      .andWhere('purpose = :purpose', {
        purpose: VerificationCodePurpose.PASSWORD_RESET,
      })
      .andWhere('used_at IS NULL')
      .execute();
  }
}
