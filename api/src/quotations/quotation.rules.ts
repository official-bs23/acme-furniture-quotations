import { addDays, IsoDate, toDhakaDate } from '../common/dates';
import { FieldError } from '../common/errors';
import { ErrorCode } from '../common/messages';
import { APPROVAL_THRESHOLD_POISHA, Poisha } from '../common/money';
import { QuotationStatus } from '../database/schema';

/** A sent quotation is valid through the 15th calendar day after the Dhaka date it was sent. */
export const VALIDITY_DAYS = 15;

export const MAX_QUANTITY = 9_999;

export interface LineRequest {
  productId: string;
  quantity: number;
}

export interface PriceListEntry {
  id: string;
  name: string;
  unitPricePoisha: Poisha;
  isActive: boolean;
}

export interface PricedLine {
  position: number;
  productId: string;
  productName: string;
  unitPricePoisha: Poisha;
  quantity: number;
  lineTotalPoisha: Poisha;
}

export type PricingResult =
  { ok: true; lines: PricedLine[]; totalPoisha: Poisha } | { ok: false; errors: FieldError[] };

function lineError(request: LineRequest, product: PriceListEntry | undefined, index: number): FieldError | null {
  if (!Number.isInteger(request.quantity) || request.quantity < 1 || request.quantity > MAX_QUANTITY) {
    return { field: `lines[${index}].quantity`, code: 'OUT_OF_RANGE' };
  }
  if (!product) return { field: `lines[${index}].product_id`, code: 'PRODUCT_NOT_FOUND' };
  if (!product.isActive) return { field: `lines[${index}].product_id`, code: 'PRODUCT_INACTIVE' };
  return null;
}

/**
 * Prices new lines from today's price list. Each line keeps the product's name and price as they are now,
 * so a later price change never alters it. The total is always computed here, never taken from a client.
 */
export function priceLines(requests: LineRequest[], priceList: Map<string, PriceListEntry>): PricingResult {
  const errors = requests
    .map((request, index) => lineError(request, priceList.get(request.productId), index))
    .filter((error): error is FieldError => error !== null);
  if (errors.length > 0) return { ok: false, errors };
  const lines = requests.map((request, index) => {
    const product = priceList.get(request.productId) as PriceListEntry;
    return {
      position: index + 1,
      productId: product.id,
      productName: product.name,
      unitPricePoisha: product.unitPricePoisha,
      quantity: request.quantity,
      lineTotalPoisha: product.unitPricePoisha * request.quantity,
    };
  });
  return { ok: true, lines, totalPoisha: totalOf(lines) };
}

export function totalOf(lines: Pick<PricedLine, 'lineTotalPoisha'>[]): Poisha {
  return lines.reduce((sum, line) => sum + line.lineTotalPoisha, 0);
}

/** Strictly above ৳ 1,00,000 needs the director; exactly ৳ 1,00,000 does not. */
export function needsApproval(totalPoisha: Poisha): boolean {
  return totalPoisha > APPROVAL_THRESHOLD_POISHA;
}

/** The last Dhaka calendar date on which a quotation sent at `sentAt` can be accepted. */
export function validUntil(sentAt: Date): IsoDate {
  return addDays(toDhakaDate(sentAt), VALIDITY_DAYS);
}

export function isPastValidity(lastValidDay: IsoDate | null, today: IsoDate): boolean {
  return lastValidDay !== null && today > lastValidDay;
}

export function nextVersion(versions: number[]): number {
  return versions.reduce((max, version) => Math.max(max, version), 0) + 1;
}

export const QUOTATION_ACTIONS = [
  'submit',
  'approve',
  'return',
  'send',
  'accept',
  'reject',
  'expire',
  'cancel',
] as const;
export type QuotationAction = (typeof QUOTATION_ACTIONS)[number];

export interface TransitionContext {
  needsApproval: boolean;
  hasLines: boolean;
  expired: boolean;
}

export type Transition = { ok: true; status: QuotationStatus } | { ok: false; code: ErrorCode };

export const OPEN_STATUSES: readonly QuotationStatus[] = ['draft', 'pending_approval', 'approved', 'sent'];

const MOVES: Record<QuotationAction, Partial<Record<QuotationStatus, QuotationStatus>>> = {
  submit: { draft: 'pending_approval' },
  approve: { pending_approval: 'approved' },
  return: { pending_approval: 'draft' },
  send: { draft: 'sent', approved: 'sent' },
  accept: { sent: 'accepted' },
  reject: { sent: 'rejected' },
  expire: { sent: 'expired' },
  cancel: { draft: 'cancelled', pending_approval: 'cancelled', approved: 'cancelled', sent: 'cancelled' },
};

function guard(current: QuotationStatus, action: QuotationAction, ctx: TransitionContext): ErrorCode | null {
  if ((action === 'submit' || action === 'send') && !ctx.hasLines) return 'EMPTY_QUOTATION';
  if (action === 'submit' && !ctx.needsApproval) return 'INVALID_TRANSITION';
  if (action === 'send' && current === 'draft' && ctx.needsApproval) return 'APPROVAL_REQUIRED';
  if (action === 'accept' && ctx.expired) return 'QUOTATION_EXPIRED';
  return null;
}

/** The one place that decides every quotation status change. */
export function nextStatus(current: QuotationStatus, action: QuotationAction, ctx: TransitionContext): Transition {
  if (action === 'accept' && current === 'expired') return { ok: false, code: 'QUOTATION_EXPIRED' };
  const target = MOVES[action][current];
  if (!target) return { ok: false, code: 'INVALID_TRANSITION' };
  const refused = guard(current, action, ctx);
  return refused ? { ok: false, code: refused } : { ok: true, status: target };
}
