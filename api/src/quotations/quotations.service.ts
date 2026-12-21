import { Inject, Injectable } from '@nestjs/common';
import { asc, desc, eq, inArray } from 'drizzle-orm';
import { AuditEntry, AuditService } from '../audit/audit.service';
import { CallerContext } from '../common/caller-context';
import { Clock } from '../common/clock';
import { conflict, notFound, validationError } from '../common/errors';
import { Database, DATABASE, Executor, Transaction } from '../database/database';
import { deals, quotationLines, quotations } from '../database/schema';
import { isClosed, stageAfterSending } from '../deals/deal.rules';
import { dealSnapshot, DealRow, DealsService } from '../deals/deals.service';
import { ProductsService } from '../products/products.service';
import { ExpiryService } from './expiry.service';
import {
  isPastValidity,
  needsApproval,
  nextStatus,
  nextVersion,
  PricedLine,
  priceLines,
  QuotationAction,
  totalOf,
  validUntil,
} from './quotation.rules';
import { LineDto } from './quotations.dto';
import { LineRow, QuotationJson, quotationJson, QuotationRow, quotationSnapshot } from './quotation.views';

/** What an action changes besides the status, and any further history entries it needs. */
type Effect = (ctx: {
  tx: Transaction;
  quotation: QuotationRow;
  deal: DealRow;
  now: Date;
}) => Promise<{ set?: Partial<QuotationRow>; entries?: AuditEntry[] }>;

const noEffect: Effect = async () => ({});

@Injectable()
export class QuotationsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly deals: DealsService,
    private readonly products: ProductsService,
    private readonly expiry: ExpiryService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  async create(caller: CallerContext, dealId: string, lines: LineDto[]): Promise<QuotationJson> {
    const id = await this.db.transaction(async (tx) => {
      const deal = await this.deals.findVisible(tx, caller, dealId, true);
      if (isClosed(deal.stage)) throw conflict('DEAL_CLOSED');
      const priced = await this.price(tx, lines);
      return this.insertVersion(tx, caller, deal, priced, null, 'created');
    });
    return this.get(caller, id);
  }

  /** Replaces the lines of a draft. Any other status is locked: the customer may have seen it. */
  async replaceLines(caller: CallerContext, id: string, lines: LineDto[]): Promise<QuotationJson> {
    await this.db.transaction(async (tx) => {
      const { quotation } = await this.load(tx, caller, id);
      if (quotation.status !== 'draft') throw conflict('QUOTATION_LOCKED');
      const priced = await this.price(tx, lines);
      await tx.delete(quotationLines).where(eq(quotationLines.quotationId, id));
      await this.insertLines(tx, id, priced);
      const totalPoisha = totalOf(priced);
      const [after] = await tx
        .update(quotations)
        .set({ totalPoisha, needsApproval: needsApproval(totalPoisha) })
        .where(eq(quotations.id, id))
        .returning();
      await this.audit.record(tx, [
        {
          entityType: 'quotation',
          entityId: id,
          dealId: quotation.dealId,
          action: 'lines_changed',
          before: quotationSnapshot(quotation),
          after: { ...quotationSnapshot(after), lines: priced.length },
          actorId: caller.userId,
        },
      ]);
    });
    return this.get(caller, id);
  }

  /** A new Draft version copied from an earlier one, at the earlier version's prices. */
  async revise(caller: CallerContext, id: string): Promise<QuotationJson> {
    const newId = await this.db.transaction(async (tx) => {
      const { quotation, deal } = await this.load(tx, caller, id, true);
      if (isClosed(deal.stage)) throw conflict('DEAL_CLOSED');
      const source = await tx
        .select()
        .from(quotationLines)
        .where(eq(quotationLines.quotationId, quotation.id))
        .orderBy(asc(quotationLines.position));
      const copied: PricedLine[] = source.map(
        ({ position, productId, productName, unitPricePoisha, quantity, lineTotalPoisha }) => ({
          position,
          productId,
          productName,
          unitPricePoisha,
          quantity,
          lineTotalPoisha,
        }),
      );
      return this.insertVersion(tx, caller, deal, copied, quotation.id, 'revised');
    });
    return this.get(caller, newId);
  }

  async get(caller: CallerContext, id: string): Promise<QuotationJson> {
    await this.expiry.expireOverdue({ quotationId: id });
    const { quotation } = await this.load(this.db, caller, id);
    return quotationJson(quotation, await this.linesOf(this.db, [id]));
  }

  async listForDeal(caller: CallerContext, dealId: string): Promise<QuotationJson[]> {
    await this.deals.findVisible(this.db, caller, dealId);
    await this.expiry.expireOverdue({ dealId });
    const rows = await this.db
      .select()
      .from(quotations)
      .where(eq(quotations.dealId, dealId))
      .orderBy(desc(quotations.version));
    const lines = await this.linesOf(
      this.db,
      rows.map((row) => row.id),
    );
    return rows.map((row) =>
      quotationJson(
        row,
        lines.filter((line) => line.quotationId === row.id),
      ),
    );
  }

  submit(caller: CallerContext, id: string) {
    return this.act(caller, id, 'submit', 'submitted', async () => ({ set: { returnNote: null } }));
  }

  send(caller: CallerContext, id: string) {
    return this.act(caller, id, 'send', 'sent', async ({ tx, deal, now }) => {
      const stage = stageAfterSending(deal.stage);
      const entries: AuditEntry[] = [];
      if (stage !== deal.stage) {
        const [after] = await tx.update(deals).set({ stage }).where(eq(deals.id, deal.id)).returning();
        entries.push({
          entityType: 'deal',
          entityId: deal.id,
          dealId: deal.id,
          action: 'stage_changed',
          before: dealSnapshot(deal),
          after: dealSnapshot(after),
          actorId: null,
        });
      }
      return { set: { sentAt: now, validUntil: validUntil(now) }, entries };
    });
  }

  reject(caller: CallerContext, id: string, reason?: string) {
    return this.act(caller, id, 'reject', 'rejected', async ({ now }) => ({
      set: { rejectedAt: now, rejectionReason: reason ?? null },
    }));
  }

  approve(caller: CallerContext, id: string) {
    return this.act(caller, id, 'approve', 'approved', async ({ now }) => ({
      set: { approvedBy: caller.userId, approvedAt: now },
    }));
  }

  returnToDraft(caller: CallerContext, id: string, note: string) {
    return this.act(caller, id, 'return', 'returned', async () => ({
      set: { returnNote: note, approvedBy: null, approvedAt: null },
    }));
  }

  /**
   * The customer accepted: the quotation becomes Accepted, the deal Won with its total, and every other open
   * quotation of the deal Cancelled. One transaction with the deal row locked, so it all happens or none of it.
   */
  accept(caller: CallerContext, id: string) {
    return this.act(caller, id, 'accept', 'accepted', async ({ tx, quotation, deal, now }) => {
      if (isClosed(deal.stage)) throw conflict('DEAL_CLOSED');
      const [won] = await tx
        .update(deals)
        .set({ stage: 'won', wonQuotationId: quotation.id, wonAmountPoisha: quotation.totalPoisha, wonAt: now })
        .where(eq(deals.id, deal.id))
        .returning();
      const cancelled = await this.deals.cancelOpenQuotations(tx, deal.id, caller.userId, now);
      const dealEntry: AuditEntry = {
        entityType: 'deal',
        entityId: deal.id,
        dealId: deal.id,
        action: 'won',
        before: dealSnapshot(deal),
        after: { ...dealSnapshot(won), won_quotation_id: quotation.id },
        actorId: caller.userId,
      };
      return { set: { acceptedAt: now }, entries: [dealEntry, ...cancelled] };
    });
  }

  /** Runs one status change: expire if due, lock the deal, check the rule, apply the change and record it. */
  private async act(
    caller: CallerContext,
    id: string,
    action: QuotationAction,
    label: string,
    effect: Effect = noEffect,
  ) {
    await this.expiry.expireOverdue({ quotationId: id });
    await this.db.transaction(async (tx) => {
      const { quotation, deal } = await this.load(tx, caller, id, true);
      const firstLine = await tx
        .select({ id: quotationLines.id })
        .from(quotationLines)
        .where(eq(quotationLines.quotationId, id))
        .limit(1);
      const move = nextStatus(quotation.status, action, {
        needsApproval: quotation.needsApproval,
        hasLines: firstLine.length > 0,
        expired: isPastValidity(quotation.validUntil, this.clock.todayInDhaka()),
      });
      if (!move.ok) throw conflict(move.code);
      const now = this.clock.now();
      const result = await effect({ tx, quotation, deal, now });
      const [after] = await tx
        .update(quotations)
        .set({ ...result.set, status: move.status })
        .where(eq(quotations.id, id))
        .returning();
      await this.audit.record(tx, [
        {
          entityType: 'quotation',
          entityId: id,
          dealId: deal.id,
          action: label,
          before: quotationSnapshot(quotation),
          after: quotationSnapshot(after),
          actorId: caller.userId,
        },
        ...(result.entries ?? []),
      ]);
    });
    return this.get(caller, id);
  }

  /** The quotation and its deal, if the caller may see the deal; otherwise 404. */
  private async load(executor: Executor, caller: CallerContext, id: string, lockDeal = false) {
    const [quotation] = await executor.select().from(quotations).where(eq(quotations.id, id));
    if (!quotation) throw notFound();
    const deal = await this.deals.findVisible(executor, caller, quotation.dealId, lockDeal);
    if (!lockDeal) return { quotation, deal };
    const [fresh] = await executor.select().from(quotations).where(eq(quotations.id, id));
    return { quotation: fresh, deal };
  }

  private async price(tx: Executor, lines: LineDto[]): Promise<PricedLine[]> {
    const priceList = await this.products.priceList(tx, [...new Set(lines.map((line) => line.product_id))]);
    const result = priceLines(
      lines.map((line) => ({ productId: line.product_id, quantity: line.quantity })),
      priceList,
    );
    if (!result.ok) throw validationError(result.errors);
    return result.lines;
  }

  private async insertVersion(
    tx: Transaction,
    caller: CallerContext,
    deal: DealRow,
    lines: PricedLine[],
    revisedFromId: string | null,
    label: string,
  ): Promise<string> {
    const existing = await tx
      .select({ version: quotations.version })
      .from(quotations)
      .where(eq(quotations.dealId, deal.id));
    const totalPoisha = totalOf(lines);
    const [row] = await tx
      .insert(quotations)
      .values({
        dealId: deal.id,
        version: nextVersion(existing.map((q) => q.version)),
        totalPoisha,
        needsApproval: needsApproval(totalPoisha),
        revisedFromId,
      })
      .returning();
    await this.insertLines(tx, row.id, lines);
    await this.audit.record(tx, [
      {
        entityType: 'quotation',
        entityId: row.id,
        dealId: deal.id,
        action: label,
        after: { ...quotationSnapshot(row), revised_from_id: revisedFromId },
        actorId: caller.userId,
      },
    ]);
    return row.id;
  }

  private async insertLines(tx: Executor, quotationId: string, lines: PricedLine[]): Promise<void> {
    if (lines.length === 0) return;
    await tx.insert(quotationLines).values(lines.map((line) => ({ ...line, quotationId })));
  }

  private async linesOf(executor: Executor, ids: string[]): Promise<LineRow[]> {
    if (ids.length === 0) return [];
    return executor
      .select()
      .from(quotationLines)
      .where(inArray(quotationLines.quotationId, ids))
      .orderBy(asc(quotationLines.position));
  }
}
