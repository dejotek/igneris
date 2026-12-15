import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, Validate } from 'class-validator';
import {
  IsIgnerisEmailConstraint,
  MaxPasswordLengthConstraint,
} from './auth.validators.js';

export class VerifyEmailDto {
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
    description: 'Aktualne hasło konta (maksymalnie 128 znaków Unicode).',
  })
  @IsString()
  @IsNotEmpty()
  @Validate(MaxPasswordLengthConstraint)
  password!: string;

  @ApiProperty({
    example: '042819',
    description: 'Sześciocyfrowy jednorazowy kod potwierdzenia adresu e-mail.',
  })
  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}
