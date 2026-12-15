import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type {
  AuthMessageResponse,
  VerifyEmailResponse,
} from '@igneris/contracts';
import { ProblemDetailsDto } from '../../common/dto/problem-details.dto.js';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResendVerificationCodeDto } from './dto/resend-verification-code.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';

const ONE_MINUTE_MS = 60_000;

@ApiTags('Auth')
@ApiExtraModels(ProblemDetailsDto)
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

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
}
