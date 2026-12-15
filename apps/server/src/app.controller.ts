import { Controller, Get, Header } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import type { HealthResponse } from '@igneris/contracts';
import { AppService } from './app.service.js';
import { ProblemDetailsDto } from './common/dto/problem-details.dto.js';
import { Public } from './modules/auth/decorators/public.decorator.js';

@ApiTags('Health')
@ApiExtraModels(ProblemDetailsDto)
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get('health')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Sprawdzenie dostępności aplikacji',
  })
  @ApiOkResponse({
    description: 'Aplikacja i baza danych są dostępne.',
    schema: {
      example: {
        status: 'ok',
      },
    },
  })
  @ApiServiceUnavailableResponse({
    description: 'Baza danych jest niedostępna.',
    content: {
      'application/problem+json': {
        schema: {
          $ref: getSchemaPath(ProblemDetailsDto),
        },
      },
    },
  })
  health(): Promise<HealthResponse> {
    return this.appService.health();
  }
}
