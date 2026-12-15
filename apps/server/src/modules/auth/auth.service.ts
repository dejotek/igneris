import { createHash, randomBytes } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import {
  UserRole,
  UserStatus,
  VerificationCodePurpose,
} from '@igneris/contracts';
import type {
  AuthMessageResponse,
  CurrentUserResponse,
  LoginResponse,
  RefreshResponse,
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
import {
  JWT_ACCESS_EXPIRES_IN_SECONDS,
  JWT_ALGORITHM,
  JWT_AUDIENCE,
  JWT_ISSUER,
  REFRESH_TOKEN_BYTES,
  SESSION_TTL_MS,
} from './auth.constants.js';
import type { AccessTokenPayload } from './auth.constants.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RefreshTokenDto } from './dto/refresh-token.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { ResendVerificationCodeDto } from './dto/resend-verification-code.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import type { VerifyEmailDto } from './dto/verify-email.dto.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { Session } from './entities/session.entity.js';
import { VerificationCode } from './entities/verification-code.entity.js';
import { PasswordService } from './password.service.js';
import { VerificationCodesService } from './verification-codes.service.js';

const REGISTER_ACCEPTED_MESSAGE =
  'Zgłoszenie zostało przyjęte. Jeśli podany adres e-mail kwalifikuje się do rejestracji, wysłaliśmy kod weryfikacyjny.';

const RESEND_ACCEPTED_MESSAGE =
  'Jeśli konto oczekuje na potwierdzenie adresu e-mail, wysłaliśmy nowy kod weryfikacyjny.';

const FORGOT_PASSWORD_ACCEPTED_MESSAGE =
  'Jeśli konto kwalifikuje się do odzyskiwania hasła, wysłaliśmy kod resetowania na podany adres e-mail.';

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

function generateRefreshToken(): string {
  return randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
}

function hashRefreshToken(rawToken: string): string {
  return createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

function toCurrentUserResponse(user: User): CurrentUserResponse {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    status: user.status,
    departmentId: user.departmentId,
  };
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
    private readonly departmentsService: DepartmentsService,
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
    private readonly verificationCodesService: VerificationCodesService,
    private readonly mailService: MailService,
  ) {}

  private signAccessToken(userId: string, sessionId: string): Promise<string> {
    const payload: AccessTokenPayload = {
      sub: userId,
      sid: sessionId,
    };

    return this.jwtService.signAsync(payload, {
      algorithm: JWT_ALGORITHM,
      expiresIn: JWT_ACCESS_EXPIRES_IN_SECONDS,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  }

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

  async login(dto: LoginDto): Promise<LoginResponse> {
    const email = normalizeEmail(dto.email);

    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();

    if (!user) {
      await this.passwordService.verify(DUMMY_PASSWORD_HASH, dto.password);

      throw new ApiException(HttpStatus.UNAUTHORIZED, {
        code: 'INVALID_CREDENTIALS',
        title: 'Nieprawidłowe dane logowania',
        detail: 'Nieprawidłowy adres e-mail lub hasło.',
      });
    }

    const isPasswordValid = await this.passwordService.verify(
      user.passwordHash,
      dto.password,
    );

    if (!isPasswordValid) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, {
        code: 'INVALID_CREDENTIALS',
        title: 'Nieprawidłowe dane logowania',
        detail: 'Nieprawidłowy adres e-mail lub hasło.',
      });
    }

    this.assertAccountCanLogin(user);

    const verifiedPasswordHash = user.passwordHash;
    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashRefreshToken(rawRefreshToken);

    const { sessionId, currentUser } = await this.dataSource.transaction(
      async (manager) => {
        const lockedUser = await manager
          .getRepository(User)
          .createQueryBuilder('user')
          .addSelect('user.passwordHash')
          .setLock('pessimistic_write')
          .where('user.id = :userId', { userId: user.id })
          .getOne();

        if (!lockedUser || lockedUser.passwordHash !== verifiedPasswordHash) {
          throw new ApiException(HttpStatus.UNAUTHORIZED, {
            code: 'INVALID_CREDENTIALS',
            title: 'Nieprawidłowe dane logowania',
            detail: 'Nieprawidłowy adres e-mail lub hasło.',
          });
        }

        this.assertAccountCanLogin(lockedUser);

        const now = new Date();
        const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

        const sessionRepository = manager.getRepository(Session);
        const session = await sessionRepository.save(
          sessionRepository.create({
            userId: lockedUser.id,
            createdAt: now,
            expiresAt,
            revokedAt: null,
          }),
        );

        await manager.getRepository(RefreshToken).insert({
          sessionId: session.id,
          tokenHash,
          createdAt: now,
          usedAt: null,
        });

        return {
          sessionId: session.id,
          currentUser: toCurrentUserResponse(lockedUser),
        };
      },
    );

    const accessToken = await this.signAccessToken(currentUser.id, sessionId);

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: JWT_ACCESS_EXPIRES_IN_SECONDS,
      user: currentUser,
    };
  }

  async refresh(dto: RefreshTokenDto): Promise<RefreshResponse> {
    const tokenHash = hashRefreshToken(dto.refreshToken);

    const tokenLookup = await this.dataSource
      .getRepository(RefreshToken)
      .createQueryBuilder('token')
      .select(['token.id', 'token.sessionId'])
      .where('token.tokenHash = :tokenHash', { tokenHash })
      .getOne();

    if (!tokenLookup) {
      throw this.createInvalidRefreshTokenException();
    }

    const outcome = await this.dataSource.transaction(async (manager) => {
      const session = await manager
        .getRepository(Session)
        .createQueryBuilder('session')
        .setLock('pessimistic_write')
        .where('session.id = :sessionId', { sessionId: tokenLookup.sessionId })
        .getOne();

      const now = new Date();

      const token = await manager
        .getRepository(RefreshToken)
        .findOne({ where: { id: tokenLookup.id } });

      if (!session || !token) {
        return { ok: false as const };
      }

      if (token.usedAt !== null) {
        if (session.revokedAt === null) {
          await manager
            .getRepository(Session)
            .update({ id: session.id }, { revokedAt: now });
        }

        return { ok: false as const };
      }

      if (
        session.revokedAt !== null ||
        session.expiresAt.getTime() <= now.getTime()
      ) {
        return { ok: false as const };
      }

      const user = await manager
        .getRepository(User)
        .findOne({ where: { id: session.userId } });

      if (
        !user ||
        user.status !== UserStatus.ACTIVE ||
        user.emailVerifiedAt === null ||
        user.approvedAt === null
      ) {
        return { ok: false as const };
      }

      await manager
        .getRepository(RefreshToken)
        .update({ id: token.id }, { usedAt: now });

      const newRawRefreshToken = generateRefreshToken();
      const newTokenHash = hashRefreshToken(newRawRefreshToken);

      await manager.getRepository(RefreshToken).insert({
        sessionId: session.id,
        tokenHash: newTokenHash,
        createdAt: now,
        usedAt: null,
      });

      return {
        ok: true as const,
        userId: user.id,
        sessionId: session.id,
        refreshToken: newRawRefreshToken,
      };
    });

    if (!outcome.ok) {
      throw this.createInvalidRefreshTokenException();
    }

    const accessToken = await this.signAccessToken(
      outcome.userId,
      outcome.sessionId,
    );

    return {
      accessToken,
      refreshToken: outcome.refreshToken,
      expiresIn: JWT_ACCESS_EXPIRES_IN_SECONDS,
    };
  }

  async logout(sessionId: string): Promise<void> {
    await this.dataSource
      .getRepository(Session)
      .createQueryBuilder()
      .update(Session)
      .set({ revokedAt: new Date() })
      .where('id = :sessionId', { sessionId })
      .andWhere('revoked_at IS NULL')
      .execute();
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<AuthMessageResponse> {
    const email = normalizeEmail(dto.email);
    const user = await this.userRepository.findOne({ where: { email } });

    if (
      user &&
      (user.status === UserStatus.ACTIVE || user.status === UserStatus.PENDING)
    ) {
      const issued = await this.verificationCodesService.issueCode(
        user.id,
        VerificationCodePurpose.PASSWORD_RESET,
      );

      if (issued.status === 'issued') {
        try {
          await this.mailService.sendPasswordResetCode({
            to: user.email,
            code: issued.code,
            expiresInMinutes: issued.expiresInMinutes,
          });
        } catch {}
      }
    }

    return { message: FORGOT_PASSWORD_ACCEPTED_MESSAGE };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const email = normalizeEmail(dto.email);

    const outcome = await this.dataSource.transaction(async (manager) => {
      const user = await manager
        .getRepository(User)
        .createQueryBuilder('user')
        .setLock('pessimistic_write')
        .where('user.email = :email', { email })
        .getOne();

      if (
        !user ||
        (user.status !== UserStatus.ACTIVE &&
          user.status !== UserStatus.PENDING)
      ) {
        return { ok: false as const };
      }

      const now = new Date();
      const codeResult =
        await this.verificationCodesService.verifyCodeInTransaction(
          manager,
          user.id,
          VerificationCodePurpose.PASSWORD_RESET,
          dto.code,
          now,
        );

      if (codeResult !== 'verified') {
        return { ok: false as const };
      }

      const newPasswordHash = await this.passwordService.hash(dto.newPassword);

      await manager
        .getRepository(User)
        .update({ id: user.id }, { passwordHash: newPasswordHash });

      await manager
        .getRepository(Session)
        .createQueryBuilder()
        .update(Session)
        .set({ revokedAt: now })
        .where('user_id = :userId', { userId: user.id })
        .andWhere('revoked_at IS NULL')
        .execute();

      await manager
        .getRepository(VerificationCode)
        .createQueryBuilder()
        .update(VerificationCode)
        .set({ usedAt: now })
        .where('user_id = :userId', { userId: user.id })
        .andWhere('purpose IN (:...purposes)', {
          purposes: [
            VerificationCodePurpose.PASSWORD_RESET,
            VerificationCodePurpose.EMAIL_VERIFICATION,
          ],
        })
        .andWhere('used_at IS NULL')
        .execute();

      return { ok: true as const, email: user.email };
    });

    if (!outcome.ok) {
      throw new ApiException(HttpStatus.BAD_REQUEST, {
        code: 'PASSWORD_RESET_FAILED',
        title: 'Błąd resetowania hasła',
        detail: 'Nieprawidłowe dane lub kod resetowania hasła.',
      });
    }

    try {
      await this.mailService.sendPasswordChangedNotification({
        to: outcome.email,
      });
    } catch {}
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const email = await this.dataSource.transaction(async (manager) => {
      const user = await manager
        .getRepository(User)
        .createQueryBuilder('user')
        .addSelect('user.passwordHash')
        .setLock('pessimistic_write')
        .where('user.id = :userId', { userId })
        .getOne();

      if (
        !user ||
        user.status !== UserStatus.ACTIVE ||
        user.emailVerifiedAt === null ||
        user.approvedAt === null
      ) {
        throw new ApiException(HttpStatus.UNAUTHORIZED, {
          code: 'UNAUTHORIZED',
          title: 'Wymagane uwierzytelnienie',
          detail: 'Wymagane jest ważne uwierzytelnienie.',
        });
      }

      const isCurrentPasswordValid = await this.passwordService.verify(
        user.passwordHash,
        dto.currentPassword,
      );

      if (!isCurrentPasswordValid) {
        throw new ApiException(HttpStatus.BAD_REQUEST, {
          code: 'INVALID_CURRENT_PASSWORD',
          title: 'Nieprawidłowe aktualne hasło',
          detail: 'Podane aktualne hasło jest nieprawidłowe.',
        });
      }

      const newPasswordHash = await this.passwordService.hash(dto.newPassword);
      const now = new Date();

      await manager
        .getRepository(User)
        .update({ id: user.id }, { passwordHash: newPasswordHash });

      await manager
        .getRepository(Session)
        .createQueryBuilder()
        .update(Session)
        .set({ revokedAt: now })
        .where('user_id = :userId', { userId: user.id })
        .andWhere('revoked_at IS NULL')
        .execute();

      await manager
        .getRepository(VerificationCode)
        .createQueryBuilder()
        .update(VerificationCode)
        .set({ usedAt: now })
        .where('user_id = :userId', { userId: user.id })
        .andWhere('purpose = :purpose', {
          purpose: VerificationCodePurpose.PASSWORD_RESET,
        })
        .andWhere('used_at IS NULL')
        .execute();

      return user.email;
    });

    try {
      await this.mailService.sendPasswordChangedNotification({ to: email });
    } catch {}
  }

  private assertAccountCanLogin(user: User): void {
    if (user.status === UserStatus.PENDING) {
      if (user.emailVerifiedAt === null) {
        throw new ApiException(HttpStatus.FORBIDDEN, {
          code: 'EMAIL_NOT_VERIFIED',
          title: 'Adres e-mail nie został potwierdzony',
          detail: 'Potwierdź adres e-mail przed zalogowaniem.',
        });
      }

      throw new ApiException(HttpStatus.FORBIDDEN, {
        code: 'ACCOUNT_PENDING_APPROVAL',
        title: 'Konto oczekuje na akceptację',
        detail: 'Konto oczekuje na akceptację przez administratora.',
      });
    }

    if (user.status === UserStatus.REJECTED) {
      throw new ApiException(HttpStatus.FORBIDDEN, {
        code: 'ACCOUNT_REJECTED',
        title: 'Zgłoszenie zostało odrzucone',
        detail:
          'Zgłoszenie rejestracyjne zostało odrzucone przez administratora.',
      });
    }

    if (user.status === UserStatus.BLOCKED) {
      throw new ApiException(HttpStatus.FORBIDDEN, {
        code: 'ACCOUNT_BLOCKED',
        title: 'Konto zostało zablokowane',
        detail: 'Konto jest zablokowane. Skontaktuj się z administratorem.',
      });
    }

    if (
      user.status !== UserStatus.ACTIVE ||
      user.emailVerifiedAt === null ||
      user.approvedAt === null
    ) {
      throw new ApiException(HttpStatus.FORBIDDEN, {
        code: 'ACCOUNT_INACTIVE',
        title: 'Konto nie jest aktywne',
        detail: 'Konto nie ma aktywnego dostępu do systemu.',
      });
    }
  }

  private createInvalidRefreshTokenException(): ApiException {
    return new ApiException(HttpStatus.UNAUTHORIZED, {
      code: 'INVALID_REFRESH_TOKEN',
      title: 'Nieprawidłowy token odświeżania',
      detail: 'Token odświeżania jest nieprawidłowy lub wygasł.',
    });
  }
}
