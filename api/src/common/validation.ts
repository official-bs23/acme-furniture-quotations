import { ValidationError, ValidationPipe } from '@nestjs/common';
import { FieldError, validationError } from './errors';
import { FieldErrorCode } from './messages';

const CONSTRAINT_CODES: Record<string, FieldErrorCode> = {
  isNotEmpty: 'REQUIRED',
  isDefined: 'REQUIRED',
  minLength: 'TOO_SHORT',
  maxLength: 'TOO_LONG',
  arrayMaxSize: 'TOO_LONG',
  min: 'OUT_OF_RANGE',
  max: 'OUT_OF_RANGE',
  isIn: 'NOT_ALLOWED',
  isEnum: 'NOT_ALLOWED',
  whitelistValidation: 'UNKNOWN_FIELD',
};

function codeFor(constraints: Record<string, string>, value: unknown): FieldErrorCode {
  const names = Object.keys(constraints);
  if (value === undefined || value === null || value === '') {
    if (names.includes('isNotEmpty') || names.includes('isDefined') || names.length > 0) return 'REQUIRED';
  }
  for (const name of names) {
    if (CONSTRAINT_CODES[name]) return CONSTRAINT_CODES[name];
  }
  return 'INVALID';
}

/** `lines` + `0` becomes `lines[0]`; `lines[0]` + `quantity` becomes `lines[0].quantity`. */
function fieldPath(prefix: string, property: string): string {
  if (!prefix) return property;
  return /^\d+$/.test(property) ? `${prefix}[${property}]` : `${prefix}.${property}`;
}

/** Flattens class-validator errors into one entry per bad field, with paths such as lines[0].quantity. */
export function flattenValidationErrors(errors: ValidationError[], prefix = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = fieldPath(prefix, error.property);
    const own: FieldError[] = error.constraints ? [{ field, code: codeFor(error.constraints, error.value) }] : [];
    return [...own, ...flattenValidationErrors(error.children ?? [], field)];
  });
}

/** Fields a DTO does not declare (such as salesperson_id or total) are dropped, never trusted. Bad fields answer 422. */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: false,
    transform: true,
    stopAtFirstError: true,
    exceptionFactory: (errors) => validationError(flattenValidationErrors(errors)),
  });
}
