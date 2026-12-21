/** A calendar date written as YYYY-MM-DD. */
export type IsoDate = string;

export const BUSINESS_TIME_ZONE = 'Asia/Dhaka';

const DAY_MS = 86_400_000;

const dhakaFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The calendar date in Dhaka at the given instant. */
export function toDhakaDate(instant: Date): IsoDate {
  return dhakaFormatter.format(instant);
}

function toUtcMidnight(date: IsoDate): number {
  return Date.parse(`${date}T00:00:00Z`);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(toUtcMidnight(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** The UTC instant at which a Dhaka calendar date begins (Dhaka has no daylight saving). */
export function dhakaStartOfDay(date: IsoDate): Date {
  return new Date(`${date}T00:00:00+06:00`);
}

/** A Dhaka calendar month written as YYYY-MM. */
export type IsoMonth = string;

export function isIsoMonth(value: unknown): value is IsoMonth {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** The UTC instants where a Dhaka calendar month starts (inclusive) and ends (exclusive). */
export function dhakaMonthRange(month: IsoMonth): { start: Date; end: Date } {
  const [year, monthNumber] = month.split('-').map(Number);
  const next = monthNumber === 12 ? `${year + 1}-01` : `${year}-${String(monthNumber + 1).padStart(2, '0')}`;
  return { start: dhakaStartOfDay(`${month}-01`), end: dhakaStartOfDay(`${next}-01`) };
}
