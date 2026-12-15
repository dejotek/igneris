import {
  countUnicodeCharacters,
  isValidEmail,
  isValidPassword,
  PASSWORD_MAX_LENGTH,
} from '@igneris/shared';
import { ValidatorConstraint } from 'class-validator';
import type { ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint({ name: 'isIgnerisEmail', async: false })
export class IsIgnerisEmailConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && isValidEmail(value);
  }
}

@ValidatorConstraint({ name: 'isIgnerisPassword', async: false })
export class IsIgnerisPasswordConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && isValidPassword(value);
  }
}

@ValidatorConstraint({ name: 'maxPasswordLength', async: false })
export class MaxPasswordLengthConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return (
      typeof value === 'string' &&
      countUnicodeCharacters(value) <= PASSWORD_MAX_LENGTH
    );
  }
}
