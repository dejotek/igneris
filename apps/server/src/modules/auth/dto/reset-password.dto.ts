import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, Validate } from 'class-validator';
import {
  IsIgnerisEmailConstraint,
  IsIgnerisPasswordConstraint,
} from './auth.validators.js';

export class ResetPasswordDto {
  @ApiProperty({
    example: 'jan.kowalski@example.test',
    description: 'Adres e-mail konta użytkownika.',
  })
  @IsString()
  @Validate(IsIgnerisEmailConstraint)
  email!: string;

  @ApiProperty({
    example: '042819',
    description: 'Sześciocyfrowy jednorazowy kod resetowania hasła.',
  })
  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;

  @ApiProperty({
    example: 'nowe-bezpieczne-haslo-uzytkownika',
    minLength: 15,
    maxLength: 128,
    description: 'Nowe hasło o długości od 15 do 128 znaków Unicode.',
  })
  @IsString()
  @Validate(IsIgnerisPasswordConstraint)
  newPassword!: string;
}
