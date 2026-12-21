/** Messages a screen can show as they are. Codes are stable; wording may improve. */
export const ERROR_MESSAGES = {
  VALIDATION_FAILED: 'Some fields need fixing.',
  MALFORMED_REQUEST: 'The request could not be read.',
  UNAUTHENTICATED: 'Please sign in again.',
  INVALID_CREDENTIALS: 'Email or password is wrong.',
  FORBIDDEN: 'You are not allowed to do this.',
  NOT_FOUND: 'We could not find that.',
  DUPLICATE: 'This already exists.',
  QUOTATION_LOCKED: 'Only a draft quotation can be changed. Make a new version instead.',
  INVALID_TRANSITION: 'This quotation cannot move to that status from where it is now.',
  APPROVAL_REQUIRED:
    "This quotation is above ৳ 1,00,000 and needs the director's approval before it can be sent. Submit it for approval.",
  QUOTATION_EXPIRED: 'This quotation is more than 15 days old and has expired. Make a new version.',
  DEAL_CLOSED: 'This deal is already won or lost and cannot change.',
  WON_ONLY_BY_ACCEPTANCE: 'A deal becomes Won only when the customer accepts a quotation.',
  EMPTY_QUOTATION: 'Add at least one product before this step.',
  TOO_MANY_REQUESTS: 'Too many attempts. Please wait a minute and try again.',
  INTERNAL_ERROR: 'Something went wrong. Please try again.',
} satisfies Record<string, string>;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

/** Field-level messages, keyed by a stable field error code. */
export const FIELD_MESSAGES = {
  REQUIRED: 'This field is required.',
  INVALID: 'This value is not valid.',
  TOO_SHORT: 'This value is too short.',
  TOO_LONG: 'This value is too long.',
  OUT_OF_RANGE: 'This value is out of range.',
  NOT_ALLOWED: 'This value is not allowed.',
  UNKNOWN_FIELD: 'This field is not accepted.',
  ALREADY_EXISTS: 'This value is already in use.',
  PRODUCT_NOT_FOUND: 'This product is not in the price list.',
  PRODUCT_INACTIVE: 'This product is no longer sold.',
} satisfies Record<string, string>;

export type FieldErrorCode = keyof typeof FIELD_MESSAGES;
