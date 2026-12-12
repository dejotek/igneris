import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { ApiProblemDetails } from '@igneris/contracts';

export class ProblemDetailsDto implements ApiProblemDetails {
  @ApiProperty({
    example: 'urn:igneris:problem:validation-error',
  })
  type!: string;

  @ApiProperty({
    example: 'Błąd walidacji',
  })
  title!: string;

  @ApiProperty({
    example: 400,
  })
  status!: number;

  @ApiPropertyOptional({
    example: 'Nieprawidłowe dane wejściowe.',
  })
  detail?: string;

  @ApiPropertyOptional()
  instance?: string;

  @ApiProperty({
    example: 'VALIDATION_ERROR',
  })
  code!: string;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: {
      type: 'array',
      items: {
        type: 'string',
      },
    },
    example: {
      email: ['Nieprawidłowy adres e-mail.'],
    },
  })
  fieldErrors?: Record<string, string[]>;
}
