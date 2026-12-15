import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type {
  AuthMessageResponse,
  CurrentUserResponse,
  LoginResponse,
  RefreshResponse,
  VerifyEmailResponse,
} from '@igneris/contracts';
import { ProblemDetailsDto } from '../../common/dto/problem-details.dto.js';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { AuthenticatedUser } from './decorators/current-user.decorator.js';
import { Public } from './decorators/public.decorator.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResendVerificationCodeDto } from './dto/resend-verification-code.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';

const ONE_MINUTE_MS = 60_000;

@ApiTags('Auth')
@ApiExtraModels(ProblemDetailsDto)
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: ONE_MINUTE_MS } })
  @ApiOperation({
    summary: 'Publiczna rejestracja nowego konta',
  })
  @ApiAcceptedResponse({
    description: 'Zgłoszenie rejestracyjne zostało przyjęte.',
    schema: {
      example: {
        message:
          'Zgłoszenie zostało przyjęte. Jeśli podany adres e-mail kwalifikuje się do rejestracji, wysłaliśmy kod weryfikacyjny.',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Błąd walidacji danych wejściowych.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiTooManyRequestsResponse({
    description: 'Przekroczono limit żądań.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiServiceUnavailableResponse({
    description: 'Jednostka OSP nie jest poprawnie skonfigurowana.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  register(@Body() dto: RegisterDto): Promise<AuthMessageResponse> {
    return this.authService.register(dto);
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE_MS } })
  @ApiOperation({
    summary: 'Potwierdzenie adresu e-mail za pomocą jednorazowego kodu',
  })
  @ApiOkResponse({
    description: 'Adres e-mail został potwierdzony.',
    schema: {
      example: {
        status: 'PENDING',
        message:
          'Adres e-mail został potwierdzony. Konto oczekuje na akceptację administratora.',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Nieprawidłowe dane uwierzytelniające lub kod weryfikacyjny.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiTooManyRequestsResponse({
    description: 'Przekroczono limit żądań.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  verifyEmail(@Body() dto: VerifyEmailDto): Promise<VerifyEmailResponse> {
    return this.authService.verifyEmail(dto);
  }

  @Public()
  @Post('resend-verification-code')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: ONE_MINUTE_MS } })
  @ApiOperation({
    summary: 'Ponowne wysłanie kodu weryfikacyjnego na adres e-mail',
  })
  @ApiAcceptedResponse({
    description: 'Żądanie ponownego wysłania kodu zostało przyjęte.',
    schema: {
      example: {
        message:
          'Jeśli konto oczekuje na potwierdzenie adresu e-mail, wysłaliśmy nowy kod weryfikacyjny.',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Błąd walidacji danych wejściowych.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiTooManyRequestsResponse({
    description: 'Przekroczono limit żądań.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  resendVerificationCode(
    @Body() dto: ResendVerificationCodeDto,
  ): Promise<AuthMessageResponse> {
    return this.authService.resendVerificationCode(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: ONE_MINUTE_MS } })
  @ApiOperation({
    summary: 'Logowanie użytkownika i rozpoczęcie sesji',
  })
  @ApiOkResponse({
    description: 'Zwraca access token, refresh token oraz dane użytkownika.',
  })
  @ApiBadRequestResponse({
    description: 'Błąd walidacji danych wejściowych.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Nieprawidłowy adres e-mail lub hasło.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiForbiddenResponse({
    description:
      'Konto nie może się zalogować (niepotwierdzone, niezaakceptowane, odrzucone lub zablokowane).',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiTooManyRequestsResponse({
    description: 'Przekroczono limit żądań.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  login(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.authService.login(dto);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE_MS } })
  @ApiOperation({
    summary: 'Odnowienie tokenów z jednorazową rotacją refresh tokena',
  })
  @ApiOkResponse({
    description: 'Zwraca nową parę access token oraz refresh token.',
  })
  @ApiBadRequestResponse({
    description: 'Nieprawidłowy format tokena odświeżania.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description:
      'Token odświeżania jest nieprawidłowy, zużyty lub sesja wygasła.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiTooManyRequestsResponse({
    description: 'Przekroczono limit żądań.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  refresh(@Body() dto: RefreshTokenDto): Promise<RefreshResponse> {
    return this.authService.refresh(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Wylogowanie i unieważnienie bieżącej sesji',
  })
  @ApiNoContentResponse({
    description: 'Bieżąca sesja została unieważniona.',
  })
  @ApiUnauthorizedResponse({
    description: 'Brak ważnego tokena dostępowego lub aktywnej sesji.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  logout(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.authService.logout(user.sessionId);
  }

  @Get('me')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Pobranie podstawowych danych aktualnie zalogowanego użytkownika',
  })
  @ApiOkResponse({
    description: 'Podstawowe dane uwierzytelnionego użytkownika.',
    schema: {
      example: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'jan.kowalski@example.test',
        role: 'MEMBER',
        status: 'ACTIVE',
        departmentId: '22222222-2222-4222-8222-222222222222',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Brak ważnego tokena dostępowego lub aktywnej sesji.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  me(@CurrentUser() user: AuthenticatedUser): CurrentUserResponse {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      departmentId: user.departmentId,
    };
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: ONE_MINUTE_MS } })
  @ApiOperation({
    summary: 'Wysłanie jednorazowego kodu resetowania hasła',
  })
  @ApiAcceptedResponse({
    description: 'Żądanie odzyskiwania hasła zostało przyjęte.',
    schema: {
      example: {
        message:
          'Jeśli konto kwalifikuje się do odzyskiwania hasła, wysłaliśmy kod resetowania na podany adres e-mail.',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Błąd walidacji danych wejściowych.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiTooManyRequestsResponse({
    description: 'Przekroczono limit żądań.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  forgotPassword(@Body() dto: ForgotPasswordDto): Promise<AuthMessageResponse> {
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 5, ttl: ONE_MINUTE_MS } })
  @ApiOperation({
    summary: 'Ustawienie nowego hasła za pomocą kodu resetowania',
  })
  @ApiNoContentResponse({
    description: 'Hasło zostało zmienione, a wszystkie sesje unieważnione.',
  })
  @ApiBadRequestResponse({
    description: 'Nieprawidłowe dane lub kod resetowania hasła.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiTooManyRequestsResponse({
    description: 'Przekroczono limit żądań.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    return this.authService.resetPassword(dto);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 5, ttl: ONE_MINUTE_MS } })
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Zmiana hasła aktualnie zalogowanego użytkownika',
  })
  @ApiNoContentResponse({
    description: 'Hasło zostało zmienione, a wszystkie sesje unieważnione.',
  })
  @ApiBadRequestResponse({
    description: 'Nieprawidłowe aktualne hasło lub błąd walidacji.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Brak ważnego tokena dostępowego lub aktywnej sesji.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  @ApiTooManyRequestsResponse({
    description: 'Przekroczono limit żądań.',
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  })
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    return this.authService.changePassword(user.id, dto);
  }
}
