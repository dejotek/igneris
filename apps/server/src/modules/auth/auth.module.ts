import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DepartmentsModule } from '../departments/departments.module.js';
import { MailModule } from '../mail/mail.module.js';
import { User } from '../users/entities/user.entity.js';
import { UsersModule } from '../users/users.module.js';
import {
  JWT_ACCESS_EXPIRES_IN_SECONDS,
  JWT_ALGORITHM,
  JWT_AUDIENCE,
  JWT_ISSUER,
} from './auth.constants.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { Session } from './entities/session.entity.js';
import { VerificationCode } from './entities/verification-code.entity.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import { PasswordModule } from './password.module.js';
import { VerificationCodesService } from './verification-codes.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Session, RefreshToken, VerificationCode]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          algorithm: JWT_ALGORITHM,
          expiresIn: JWT_ACCESS_EXPIRES_IN_SECONDS,
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        },
      }),
    }),
    PasswordModule,
    DepartmentsModule,
    UsersModule,
    MailModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, VerificationCodesService, JwtAuthGuard, RolesGuard],
  exports: [
    AuthService,
    PasswordModule,
    VerificationCodesService,
    JwtModule,
    TypeOrmModule,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class AuthModule {}
