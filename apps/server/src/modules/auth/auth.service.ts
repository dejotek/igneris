import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  UserRole,
  UserStatus,
  VerificationCodePurpose,
} from '@igneris/contracts';
import type {
  AuthMessageResponse,
  VerifyEmailResponse,
} from '@igneris/contracts';
import { normalizeEmail } from '@igneris/shared';
import { DataSource } from 'typeorm';
import type { Repository } from 'typeorm';
import { ApiException } from '../../common/exceptions/api.exception.js';
import { DepartmentsService } from '../departments/departments.service.js';
import { MailService } from '../mail/mail.service.js';
import { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { ResendVerificationCodeDto } from './dto/resend-verification-code.dto.js';
import type { VerifyEmailDto } from './dto/verify-email.dto.js';
import { PasswordService } from './password.service.js';
import { VerificationCodesService } from './verification-codes.service.js';

const REGISTER_ACCEPTED_MESSAGE =
  'Zgłoszenie zostało przyjęte. Jeśli podany adres e-mail kwalifikuje się do rejestracji, wysłaliśmy kod weryfikacyjny.';

const RESEND_ACCEPTED_MESSAGE =
  'Jeśli konto oczekuje na potwierdzenie adresu e-mail, wysłaliśmy nowy kod weryfikacyjny.';

const DUMMY_PASSWORD_HASH =
  '$argon2id$v=19$m=19456,t=2,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

export type SendVerificationCodeResult =
  | { sent: true }
  | {
      sent: false;
      reason:
        | 'not_found'
        | 'not_eligible'
        | 'cooldown'
        | 'hourly_limit'
        | 'smtp_error';
    };

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly departmentsService: DepartmentsService,
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
    private readonly verificationCodesService: VerificationCodesService,
    private readonly mailService: MailService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthMessageResponse> {
    const departments = await this.departmentsService.findAll();

    if (departments.length !== 1) {
      throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, {
        code: 'DEPARTMENT_NOT_CONFIGURED',
        title: 'Błąd konfiguracji systemu',
        detail:
          'Rejestracja jest chwilowo niedostępna z powodu konfiguracji jednostki.',
      });
    }

    let createdAccount: { id: string; email: string };

    try {
      createdAccount = await this.usersService.createAccount({
        departmentId: departments[0].id,
        email: dto.email,
        password: dto.password,
        role: UserRole.MEMBER,
        approvedAt: null,
        approvedById: null,
      });
    } catch (error) {
      if (
        error instanceof ApiException &&
        error.body.code === 'EMAIL_ALREADY_EXISTS'
      ) {
        return { message: REGISTER_ACCEPTED_MESSAGE };
      }

      throw error;
    }

    await this.issueAndSendEmailVerificationCode(
      createdAccount.id,
      createdAccount.email,
    );

    return { message: REGISTER_ACCEPTED_MESSAGE };
  }

  async issueAndSendEmailVerificationCode(
    userId: string,
    email: string,
  ): Promise<SendVerificationCodeResult> {
    const issued = await this.verificationCodesService.issueCode(
      userId,
      VerificationCodePurpose.EMAIL_VERIFICATION,
    );

    if (issued.status !== 'issued') {
      return { sent: false, reason: issued.status };
    }

    try {
      await this.mailService.sendEmailVerificationCode({
        to: email,
        code: issued.code,
        expiresInMinutes: issued.expiresInMinutes,
      });

      return { sent: true };
    } catch {
      return { sent: false, reason: 'smtp_error' };
    }
  }

  async resendVerificationCode(
    dto: ResendVerificationCodeDto,
  ): Promise<AuthMessageResponse> {
    const email = normalizeEmail(dto.email);
    const user = await this.userRepository.findOne({ where: { email } });

    if (
      user &&
      user.status === UserStatus.PENDING &&
      user.emailVerifiedAt === null
    ) {
      await this.issueAndSendEmailVerificationCode(user.id, user.email);
    }

    return { message: RESEND_ACCEPTED_MESSAGE };
  }

  async verifyEmail(dto: VerifyEmailDto): Promise<VerifyEmailResponse> {
    const email = normalizeEmail(dto.email);

    const outcome = await this.dataSource.transaction(async (manager) => {
      const user = await manager
        .getRepository(User)
        .createQueryBuilder('user')
        .addSelect('user.passwordHash')
        .setLock('pessimistic_write')
        .where('user.email = :email', { email })
        .getOne();

      if (
        !user ||
        user.status !== UserStatus.PENDING ||
        user.emailVerifiedAt !== null
      ) {
        return { ok: false as const, runDummyVerify: true };
      }

      const isPasswordValid = await this.passwordService.verify(
        user.passwordHash,
        dto.password,
      );

      if (!isPasswordValid) {
        return { ok: false as const, runDummyVerify: false };
      }

      const verifiedAt = new Date();

      const codeResult =
        await this.verificationCodesService.verifyCodeInTransaction(
          manager,
          user.id,
          VerificationCodePurpose.EMAIL_VERIFICATION,
          dto.code,
          verifiedAt,
        );

      if (codeResult !== 'verified') {
        return { ok: false as const, runDummyVerify: false };
      }

      const nextStatus =
        user.approvedAt !== null ? UserStatus.ACTIVE : UserStatus.PENDING;

      await manager
        .getRepository(User)
        .update(
          { id: user.id },
          { emailVerifiedAt: verifiedAt, status: nextStatus },
        );

      return { ok: true as const, status: nextStatus };
    });

    if (!outcome.ok) {
      if (outcome.runDummyVerify) {
        await this.passwordService.verify(DUMMY_PASSWORD_HASH, dto.password);
      }

      throw new ApiException(HttpStatus.BAD_REQUEST, {
        code: 'EMAIL_VERIFICATION_FAILED',
        title: 'Błąd weryfikacji adresu e-mail',
        detail: 'Nieprawidłowe dane uwierzytelniające lub kod weryfikacyjny.',
      });
    }

    return {
      status: outcome.status,
      message:
        outcome.status === UserStatus.ACTIVE
          ? 'Adres e-mail został potwierdzony. Konto jest aktywne.'
          : 'Adres e-mail został potwierdzony. Konto oczekuje na akceptację administratora.',
    };
  }
}
