import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';
import { REFRESH_TOKEN_PATTERN } from '../auth.constants.js';

export class RefreshTokenDto {
  @ApiProperty({
    example: 'dGhpcy1pcy1hLTMyLWJ5dGUtcmFuZG9tLXRva2VuLTE',
    description: 'Jednorazowy token odświeżania sesji (base64url, 32 bajty).',
  })
  @IsString()
  @Matches(REFRESH_TOKEN_PATTERN)
  refreshToken!: string;
}
