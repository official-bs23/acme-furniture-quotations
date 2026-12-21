import { IsoDate, IsoMonth, isIsoMonth } from '../common/dates';

/** The month asked for, or the current Dhaka month; null when the text is not YYYY-MM. */
export function resolveMonth(requested: string | undefined, today: IsoDate): IsoMonth | null {
  if (requested === undefined) return today.slice(0, 7);
  return isIsoMonth(requested) ? requested : null;
}
