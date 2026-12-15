import { ApiProperty } from '@nestjs/swagger';
import { IsString, Validate } from 'class-validator';
import { IsIgnerisEmailConstraint } from './auth.validators.js';

export class ForgotPasswordDto {
  @ApiProperty({
    example: 'jan.kowalski@example.test',
    description:
      'Adres e-mail konta, dla którego ma zostać wysłany kod resetowania hasła.',
  })
  @IsString()
  @Validate(IsIgnerisEmailConstraint)
  email!: string;
}
