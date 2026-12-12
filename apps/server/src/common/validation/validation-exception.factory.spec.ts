import { describe, expect, it } from 'vitest';
import { createValidationException } from './validation-exception.factory.js';

describe('createValidationException', () => {
  it('should return an RFC 9457 validation problem', () => {
    const exception = createValidationException([
      {
        property: 'email',
        constraints: {
          isEmail: 'Invalid email',
        },
      },
    ]);

    expect(exception.getStatus()).toBe(400);

    expect(exception.body).toEqual({
      type: 'urn:igneris:problem:validation-error',
      title: 'Błąd walidacji',
      status: 400,
      detail: 'Nieprawidłowe dane wejściowe.',
      code: 'VALIDATION_ERROR',
      fieldErrors: {
        email: ['Nieprawidłowy adres e-mail.'],
      },
    });
  });

  it('should handle nested validation errors', () => {
    const exception = createValidationException([
      {
        property: 'address',
        children: [
          {
            property: 'city',
            constraints: {
              isNotEmpty: 'City is required',
            },
          },
        ],
      },
    ]);

    expect(exception.body.fieldErrors).toEqual({
      'address.city': ['Pole nie może być puste.'],
    });
  });

  it('should reject unknown properties', () => {
    const exception = createValidationException([
      {
        property: 'role',
        constraints: {
          whitelistValidation: 'Unknown property',
        },
      },
    ]);

    expect(exception.body.fieldErrors).toEqual({
      role: ['Niedozwolone pole.'],
    });
  });

  it('should not expose original validation messages', () => {
    const exception = createValidationException([
      {
        property: 'password',
        constraints: {
          unknownRule: 'Sensitive internal information',
        },
      },
    ]);

    expect(exception.body.fieldErrors).toEqual({
      password: ['Nieprawidłowa wartość.'],
    });
  });
});
