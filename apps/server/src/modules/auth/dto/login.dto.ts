import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Validate } from 'class-validator';
import {
  IsIgnerisEmailConstraint,
  MaxPasswordLengthConstraint,
} from './auth.validators.js';

export class LoginDto {
  @ApiProperty({
    example: 'jan.kowalski@example.test',
    description: 'Adres e-mail konta użytkownika.',
  })
  @IsString()
  @Validate(IsIgnerisEmailConstraint)
  email!: string;

  @ApiProperty({
    example: 'bezpieczne-haslo-uzytkownika',
    maxLength: 128,
    description: 'Hasło konta użytkownika (maksymalnie 128 znaków Unicode).',
  })
  @IsString()
  @IsNotEmpty()
  @Validate(MaxPasswordLengthConstraint)
  password!: string;
}
