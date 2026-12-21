/** Money is kept as whole poisha (1 taka = 100 poisha) so sums are exact. */
export type Poisha = number;

export const POISHA_PER_TAKA = 100;

/** Quotations whose total is above this need the director's approval (৳ 1,00,000). */
export const APPROVAL_THRESHOLD_POISHA: Poisha = 100_000 * POISHA_PER_TAKA;

/** The largest amount the API accepts: ৳ 99,99,99,999.99. */
export const MAX_POISHA: Poisha = 99_999_999_999;

const DECIMAL = /^\d{1,9}(\.\d{1,2})?$/;

/** "63000.50" becomes 6300050; null when the text is not a positive amount with at most two decimals. */
export function toPoisha(text: string): Poisha | null {
  if (!DECIMAL.test(text)) return null;
  const [whole, fraction = ''] = text.split('.');
  return Number(whole) * POISHA_PER_TAKA + Number(fraction.padEnd(2, '0'));
}

/** 6300050 becomes "63000.50". */
export function fromPoisha(poisha: Poisha): string {
  const whole = Math.floor(poisha / POISHA_PER_TAKA);
  const fraction = String(poisha % POISHA_PER_TAKA).padStart(2, '0');
  return `${whole}.${fraction}`;
}
