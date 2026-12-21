import { ErrorCode, FieldErrorCode } from './messages';

export interface FieldError {
  field: string;
  code: FieldErrorCode;
}

/** An expected failure with a stable code; turned into problem+json by the error filter. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    readonly fieldErrors: FieldError[] = [],
  ) {
    super(code);
  }
}

export const validationError = (fieldErrors: FieldError[]): AppError =>
  new AppError(422, 'VALIDATION_FAILED', fieldErrors);
export const notFound = (): AppError => new AppError(404, 'NOT_FOUND');
export const forbidden = (): AppError => new AppError(403, 'FORBIDDEN');
export const unauthenticated = (): AppError => new AppError(401, 'UNAUTHENTICATED');
export const conflict = (code: ErrorCode): AppError => new AppError(409, code);

/** True when a database error is a unique-constraint violation. */
export function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === 'object'; depth += 1) {
    const candidate = current as { code?: string; cause?: unknown };
    if (candidate.code === '23505') return true;
    current = candidate.cause;
  }
  return false;
}
