import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DepartmentsModule } from '../departments/departments.module.js';
import { MailModule } from '../mail/mail.module.js';
import { User } from '../users/entities/user.entity.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { VerificationCode } from './entities/verification-code.entity.js';
import { PasswordModule } from './password.module.js';
import { VerificationCodesService } from './verification-codes.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, VerificationCode]),
    PasswordModule,
    DepartmentsModule,
    UsersModule,
    MailModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, VerificationCodesService],
  exports: [AuthService, PasswordModule, VerificationCodesService],
})
export class AuthModule {}
