import { HttpStatus, Injectable } from '@nestjs/common';
import {
  isValidPassword,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@igneris/shared';
import argon2 from 'argon2';
import { ApiException } from '../../common/exceptions/api.exception.js';

export const PASSWORD_HASH_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

@Injectable()
export class PasswordService {
  async hash(password: string): Promise<string> {
    if (!isValidPassword(password)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_PASSWORD',
        title: 'Błąd walidacji',
        detail: `Hasło musi zawierać od ${PASSWORD_MIN_LENGTH} do ${PASSWORD_MAX_LENGTH} znaków Unicode.`,
      });
    }

    return argon2.hash(password, PASSWORD_HASH_OPTIONS);
  }

  async verify(passwordHash: string, password: string): Promise<boolean> {
    if (!passwordHash || !password) {
      return false;
    }

    try {
      return await argon2.verify(passwordHash, password);
    } catch {
      return false;
    }
  }
}
