import fc from 'fast-check';
import { addDays, dhakaMonthRange, toDhakaDate } from '../../src/common/dates';
import { fromPoisha, MAX_POISHA, toPoisha } from '../../src/common/money';
import { needsApproval, priceLines, PriceListEntry, validUntil } from '../../src/quotations/quotation.rules';

const instant = fc.date({
  min: new Date('2020-01-01T00:00:00.000Z'),
  max: new Date('2035-12-31T23:59:59.000Z'),
  noInvalidDate: true,
});

describe('properties', () => {
  it('PBT-02: money text and poisha round-trip exactly', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: MAX_POISHA }), (poisha) => toPoisha(fromPoisha(poisha)) === poisha),
    );
  });

  it('PBT-03: a quotation is valid for exactly 15 Dhaka days after it is sent', () => {
    fc.assert(
      fc.property(instant, (sentAt) => {
        const last = validUntil(sentAt);
        return last === addDays(toDhakaDate(sentAt), 15) && last > toDhakaDate(sentAt);
      }),
    );
  });

  it('PBT-03: every instant falls in the Dhaka month of its Dhaka date', () => {
    fc.assert(
      fc.property(instant, (at) => {
        const { start, end } = dhakaMonthRange(toDhakaDate(at).slice(0, 7));
        return start <= at && at < end;
      }),
    );
  });

  it('the total is the sum of the line totals and decides approval', () => {
    const product: PriceListEntry = { id: 'p', name: 'p', unitPricePoisha: 150_000, isActive: true };
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 1, max: 9_999 }), { minLength: 1, maxLength: 20 }), (quantities) => {
        const result = priceLines(
          quantities.map((quantity) => ({ productId: 'p', quantity })),
          new Map([['p', product]]),
        );
        if (!result.ok) return false;
        const sum = quantities.reduce((total, quantity) => total + quantity * 150_000, 0);
        return result.totalPoisha === sum && needsApproval(result.totalPoisha) === sum > 10_000_000;
      }),
    );
  });
});
