import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Validate } from 'class-validator';
import {
  IsIgnerisPasswordConstraint,
  MaxPasswordLengthConstraint,
} from './auth.validators.js';

export class ChangePasswordDto {
  @ApiProperty({
    example: 'obecne-bezpieczne-haslo-uzytkownika',
    maxLength: 128,
    description: 'Aktualne hasło konta użytkownika.',
  })
  @IsString()
  @IsNotEmpty()
  @Validate(MaxPasswordLengthConstraint)
  currentPassword!: string;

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
