import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DepartmentsModule } from '../departments/departments.module.js';
import { MailModule } from '../mail/mail.module.js';
import { User } from '../users/entities/user.entity.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { Session } from './entities/session.entity.js';
import { VerificationCode } from './entities/verification-code.entity.js';
import { RolesGuard } from './guards/roles.guard.js';
import { SessionAuthGuard } from './guards/session-auth.guard.js';
import { PasswordModule } from './password.module.js';
import { VerificationCodesService } from './verification-codes.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Session, VerificationCode]),
    PasswordModule,
    DepartmentsModule,
    UsersModule,
    MailModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    VerificationCodesService,
    SessionAuthGuard,
    RolesGuard,
  ],
  exports: [
    AuthService,
    PasswordModule,
    VerificationCodesService,
    TypeOrmModule,
    SessionAuthGuard,
    RolesGuard,
  ],
})
export class AuthModule {}
