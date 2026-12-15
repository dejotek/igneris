import { ApiProperty } from '@nestjs/swagger';
import { IsString, Validate } from 'class-validator';
import {
  IsIgnerisEmailConstraint,
  IsIgnerisPasswordConstraint,
} from './auth.validators.js';

export class RegisterDto {
  @ApiProperty({
    example: 'jan.kowalski@example.test',
    description: 'Adres e-mail konta użytkownika.',
  })
  @IsString()
  @Validate(IsIgnerisEmailConstraint)
  email!: string;

  @ApiProperty({
    example: 'bezpieczne-haslo-uzytkownika',
    minLength: 15,
    maxLength: 128,
    description: 'Hasło o długości od 15 do 128 znaków Unicode.',
  })
  @IsString()
  @Validate(IsIgnerisPasswordConstraint)
  password!: string;
}
