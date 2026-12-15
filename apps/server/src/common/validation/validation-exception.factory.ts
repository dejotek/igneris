import { HttpStatus } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import { ApiException } from '../exceptions/api.exception.js';

const VALIDATION_MESSAGES: Record<string, string> = {
  isEmail: 'Nieprawidłowy adres e-mail.',
  isString: 'Wartość musi być tekstem.',
  isNumber: 'Wartość musi być liczbą.',
  isInt: 'Wartość musi być liczbą całkowitą.',
  isBoolean: 'Wartość musi być wartością logiczną.',
  isNotEmpty: 'Pole nie może być puste.',
  isDefined: 'Pole jest wymagane.',
  isUUID: 'Nieprawidłowy identyfikator.',
  minLength: 'Wartość jest za krótka.',
  maxLength: 'Wartość jest za długa.',
  min: 'Wartość jest za mała.',
  max: 'Wartość jest za duża.',
  isEnum: 'Niedozwolona wartość.',
  matches: 'Nieprawidłowy format wartości.',
  isIgnerisEmail: 'Nieprawidłowy adres e-mail.',
  isIgnerisPassword: 'Hasło musi zawierać od 15 do 128 znaków.',
  maxPasswordLength: 'Hasło może zawierać maksymalnie 128 znaków.',
  whitelistValidation: 'Niedozwolone pole.',
};

export function createValidationException(
  errors: ValidationError[],
): ApiException {
  const fields = new Map<string, string[]>();

  function collect(items: ValidationError[], parent = ''): void {
    for (const error of items) {
      const property = error.property || '_root';
      const path = parent ? `${parent}.${property}` : property;

      if (error.constraints) {
        const messages = Object.keys(error.constraints).map(
          (rule) =>
            (Object.hasOwn(VALIDATION_MESSAGES, rule)
              ? VALIDATION_MESSAGES[rule]
              : undefined) ?? 'Nieprawidłowa wartość.',
        );

        fields.set(path, [...(fields.get(path) ?? []), ...messages]);
      }

      if (error.children?.length) {
        collect(error.children, path);
      }
    }
  }

  collect(errors);

  return new ApiException(HttpStatus.BAD_REQUEST, {
    code: 'VALIDATION_ERROR',
    title: 'Błąd walidacji',
    detail: 'Nieprawidłowe dane wejściowe.',
    fieldErrors: Object.fromEntries(fields),
  });
}
