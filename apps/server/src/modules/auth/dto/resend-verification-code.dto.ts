import { ApiProperty } from '@nestjs/swagger';
import { IsString, Validate } from 'class-validator';
import { IsIgnerisEmailConstraint } from './auth.validators.js';

export class ResendVerificationCodeDto {
  @ApiProperty({
    example: 'jan.kowalski@example.test',
    description: 'Adres e-mail konta oczekującego na weryfikację.',
  })
  @IsString()
  @Validate(IsIgnerisEmailConstraint)
  email!: string;
}
