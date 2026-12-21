import { fromPoisha } from '../common/money';
import { quotationLines, quotations } from '../database/schema';

export type QuotationRow = typeof quotations.$inferSelect;
export type LineRow = typeof quotationLines.$inferSelect;

export function lineJson(line: LineRow) {
  return {
    position: line.position,
    product_id: line.productId,
    product_name: line.productName,
    unit_price: fromPoisha(line.unitPricePoisha),
    quantity: line.quantity,
    line_total: fromPoisha(line.lineTotalPoisha),
  };
}

export function quotationJson(row: QuotationRow, lines: LineRow[]) {
  return {
    id: row.id,
    deal_id: row.dealId,
    version: row.version,
    status: row.status,
    total: fromPoisha(row.totalPoisha),
    currency: 'BDT',
    needs_approval: row.needsApproval,
    approved_by: row.approvedBy,
    approved_at: row.approvedAt,
    return_note: row.returnNote,
    sent_at: row.sentAt,
    valid_until: row.validUntil,
    accepted_at: row.acceptedAt,
    rejected_at: row.rejectedAt,
    rejection_reason: row.rejectionReason,
    cancelled_at: row.cancelledAt,
    revised_from_id: row.revisedFromId,
    lines: lines.map(lineJson),
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export type QuotationJson = ReturnType<typeof quotationJson>;

/** The audit view of a quotation: status, total and validity. */
export const quotationSnapshot = (row: QuotationRow) => ({
  version: row.version,
  status: row.status,
  total: fromPoisha(row.totalPoisha),
  valid_until: row.validUntil,
});
