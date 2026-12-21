import { isClosed, stageAfterSending, stageChangeError } from '../../src/deals/deal.rules';
import {
  isPastValidity,
  needsApproval,
  nextStatus,
  nextVersion,
  priceLines,
  PriceListEntry,
  validUntil,
} from '../../src/quotations/quotation.rules';

const ctx = { needsApproval: false, hasLines: true, expired: false };
const entry = (id: string, taka: number, isActive = true): [string, PriceListEntry] => [
  id,
  { id, name: id, unitPricePoisha: taka * 100, isActive },
];

describe('quotation rules', () => {
  it('prices lines from the price list and totals them', () => {
    const list = new Map([entry('sofa', 60_000), entry('cushion', 1_500)]);
    const result = priceLines(
      [
        { productId: 'sofa', quantity: 1 },
        { productId: 'cushion', quantity: 2 },
      ],
      list,
    );
    expect(result).toMatchObject({ ok: true, totalPoisha: 6_300_000 });
  });

  it('names every bad line', () => {
    const list = new Map([entry('old', 4_000, false)]);
    const result = priceLines(
      [
        { productId: 'old', quantity: 1 },
        { productId: 'gone', quantity: 1 },
        { productId: 'old', quantity: 10_000 },
      ],
      list,
    );
    expect(result).toEqual({
      ok: false,
      errors: [
        { field: 'lines[0].product_id', code: 'PRODUCT_INACTIVE' },
        { field: 'lines[1].product_id', code: 'PRODUCT_NOT_FOUND' },
        { field: 'lines[2].quantity', code: 'OUT_OF_RANGE' },
      ],
    });
  });

  it('needs approval only strictly above ৳ 1,00,000', () => {
    expect([needsApproval(10_000_000), needsApproval(10_000_001)]).toEqual([false, true]);
  });

  it('is valid through the 15th Dhaka day after sending', () => {
    expect(validUntil(new Date('2026-11-30T18:00:00.000Z'))).toBe('2026-12-16');
    expect(validUntil(new Date('2026-11-30T17:59:59.000Z'))).toBe('2026-12-15');
    expect([
      isPastValidity('2026-12-16', '2026-12-16'),
      isPastValidity('2026-12-16', '2026-12-17'),
      isPastValidity(null, '2027-01-01'),
    ]).toEqual([false, true, false]);
  });

  it('numbers versions one above the highest', () => {
    expect([nextVersion([]), nextVersion([1, 3, 2])]).toEqual([1, 4]);
  });

  it('allows only the moves in the status table', () => {
    expect(nextStatus('draft', 'send', ctx)).toEqual({ ok: true, status: 'sent' });
    expect(nextStatus('draft', 'accept', ctx)).toEqual({ ok: false, code: 'INVALID_TRANSITION' });
    expect(nextStatus('draft', 'send', { ...ctx, needsApproval: true })).toEqual({
      ok: false,
      code: 'APPROVAL_REQUIRED',
    });
    expect(nextStatus('draft', 'submit', ctx)).toEqual({ ok: false, code: 'INVALID_TRANSITION' });
    expect(nextStatus('draft', 'submit', { ...ctx, hasLines: false })).toEqual({ ok: false, code: 'EMPTY_QUOTATION' });
    expect(nextStatus('approved', 'send', { ...ctx, needsApproval: true })).toEqual({ ok: true, status: 'sent' });
    expect(nextStatus('sent', 'accept', { ...ctx, expired: true })).toEqual({ ok: false, code: 'QUOTATION_EXPIRED' });
    expect(nextStatus('expired', 'accept', ctx)).toEqual({ ok: false, code: 'QUOTATION_EXPIRED' });
    expect(nextStatus('sent', 'cancel', ctx)).toEqual({ ok: true, status: 'cancelled' });
    expect(nextStatus('accepted', 'cancel', ctx).ok).toBe(false);
  });
});

describe('deal rules', () => {
  it('closes on won or lost and moves to proposal when sending', () => {
    expect([isClosed('won'), isClosed('lost'), isClosed('proposal')]).toEqual([true, true, false]);
    expect([stageAfterSending('new'), stageAfterSending('qualified'), stageAfterSending('proposal')]).toEqual([
      'proposal',
      'proposal',
      'proposal',
    ]);
  });

  it('refuses won by hand and changes to a closed deal', () => {
    expect(stageChangeError('new', 'won')).toBe('WON_ONLY_BY_ACCEPTANCE');
    expect(stageChangeError('lost', 'new')).toBe('DEAL_CLOSED');
    expect(stageChangeError('new', 'qualified')).toBeNull();
  });
});
