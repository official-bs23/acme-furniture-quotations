import { Inject, Injectable } from '@nestjs/common';
import { and, count, eq, ilike, inArray, or, SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { AuditEntry, AuditService } from '../audit/audit.service';
import { CallerContext, isDirector } from '../common/caller-context';
import { Clock } from '../common/clock';
import { AppError, conflict, notFound, validationError } from '../common/errors';
import { fromPoisha, toPoisha } from '../common/money';
import { orderBy, Page, PageQueryDto, pageWindow, searchPattern, toPage } from '../common/pagination';
import { DATABASE, Database, Executor } from '../database/database';
import { customers, deals, quotations, users } from '../database/schema';
import { OPEN_STATUSES } from '../quotations/quotation.rules';
import { isClosed, stageChangeError } from './deal.rules';
import { CreateDealDto, DealQueryDto, LoseDealDto, UpdateDealDto } from './deals.dto';

export type DealRow = typeof deals.$inferSelect;

const salesperson = alias(users, 'salesperson');

const DEAL_COLUMNS = {
  deal: deals,
  customerName: customers.name,
  customerNameBn: customers.nameBn,
  salespersonName: salesperson.fullName,
};

type DealWithNames = { deal: DealRow; customerName: string; customerNameBn: string | null; salespersonName: string };

function dealJson({ deal, customerName, customerNameBn, salespersonName }: DealWithNames) {
  return {
    id: deal.id,
    title: deal.title,
    customer: { id: deal.customerId, name: customerName, name_bn: customerNameBn },
    salesperson: { id: deal.salespersonId, full_name: salespersonName },
    expected_amount: fromPoisha(deal.expectedAmountPoisha),
    currency: 'BDT',
    stage: deal.stage,
    lost_reason: deal.lostReason,
    lost_at: deal.lostAt,
    won_quotation_id: deal.wonQuotationId,
    won_amount: deal.wonAmountPoisha === null ? null : fromPoisha(deal.wonAmountPoisha),
    won_at: deal.wonAt,
    created_at: deal.createdAt,
    updated_at: deal.updatedAt,
  };
}

export type DealJson = ReturnType<typeof dealJson>;

/** The audit view of a deal: only the fields people change. */
export const dealSnapshot = (deal: DealRow) => ({
  title: deal.title,
  expected_amount: fromPoisha(deal.expectedAmountPoisha),
  stage: deal.stage,
  lost_reason: deal.lostReason,
});

/** A salesperson sees only their own deals; the director sees all. Anything else is "not found". */
export function visibleTo(caller: CallerContext): SQL | undefined {
  return isDirector(caller) ? undefined : eq(deals.salespersonId, caller.userId);
}

@Injectable()
export class DealsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  /** Loads a deal the caller may see, optionally locking it for the rest of the transaction. */
  async findVisible(executor: Executor, caller: CallerContext, id: string, lock = false): Promise<DealRow> {
    const query = executor
      .select()
      .from(deals)
      .where(and(eq(deals.id, id), visibleTo(caller)));
    const [deal] = lock ? await query.for('update') : await query;
    if (!deal) throw notFound();
    return deal;
  }

  async create(caller: CallerContext, dto: CreateDealDto): Promise<DealJson> {
    const id = await this.db.transaction(async (tx) => {
      const [customer] = await tx.select({ id: customers.id }).from(customers).where(eq(customers.id, dto.customer_id));
      if (!customer) throw validationError([{ field: 'customer_id', code: 'INVALID' }]);
      const [deal] = await tx
        .insert(deals)
        .values({
          customerId: dto.customer_id,
          salespersonId: caller.userId,
          title: dto.title,
          expectedAmountPoisha: toPoisha(dto.expected_amount) as number,
        })
        .returning();
      await this.audit.record(tx, [
        {
          entityType: 'deal',
          entityId: deal.id,
          dealId: deal.id,
          action: 'created',
          after: dealSnapshot(deal),
          actorId: caller.userId,
        },
      ]);
      return deal.id;
    });
    return this.get(caller, id);
  }

  async update(caller: CallerContext, id: string, dto: UpdateDealDto): Promise<DealJson> {
    await this.db.transaction(async (tx) => {
      const before = await this.findVisible(tx, caller, id, true);
      if (dto.stage) {
        const refused = stageChangeError(before.stage, dto.stage);
        if (refused === 'WON_ONLY_BY_ACCEPTANCE') throw new AppError(422, refused);
        if (refused) throw conflict(refused);
      }
      if (isClosed(before.stage)) throw conflict('DEAL_CLOSED');
      const [after] = await tx
        .update(deals)
        .set({
          title: dto.title,
          expectedAmountPoisha:
            dto.expected_amount === undefined ? undefined : (toPoisha(dto.expected_amount) as number),
          stage: dto.stage as DealRow['stage'] | undefined,
        })
        .where(eq(deals.id, id))
        .returning();
      await this.audit.record(tx, [
        {
          entityType: 'deal',
          entityId: id,
          dealId: id,
          action: 'updated',
          before: dealSnapshot(before),
          after: dealSnapshot(after),
          actorId: caller.userId,
        },
      ]);
    });
    return this.get(caller, id);
  }

  /** Marks an open deal Lost with a reason and cancels its open quotations, all in one transaction. */
  async lose(caller: CallerContext, id: string, dto: LoseDealDto): Promise<DealJson> {
    await this.db.transaction(async (tx) => {
      const before = await this.findVisible(tx, caller, id, true);
      if (isClosed(before.stage)) throw conflict('DEAL_CLOSED');
      const now = this.clock.now();
      const [after] = await tx
        .update(deals)
        .set({ stage: 'lost', lostReason: dto.reason, lostAt: now })
        .where(eq(deals.id, id))
        .returning();
      const entries = await this.cancelOpenQuotations(tx, id, caller.userId, now);
      entries.unshift({
        entityType: 'deal',
        entityId: id,
        dealId: id,
        action: 'lost',
        before: dealSnapshot(before),
        after: dealSnapshot(after),
        actorId: caller.userId,
      });
      await this.audit.record(tx, entries);
    });
    return this.get(caller, id);
  }

  /** Cancels every open quotation of a deal; returns the history entries to record. */
  async cancelOpenQuotations(tx: Executor, dealId: string, actorId: string, now: Date): Promise<AuditEntry[]> {
    const cancelled = await tx
      .update(quotations)
      .set({ status: 'cancelled', cancelledAt: now })
      .where(and(eq(quotations.dealId, dealId), inArray(quotations.status, [...OPEN_STATUSES])))
      .returning({ id: quotations.id, version: quotations.version });
    return cancelled.map((row) => ({
      entityType: 'quotation' as const,
      entityId: row.id,
      dealId,
      action: 'cancelled',
      after: { status: 'cancelled', version: row.version },
      actorId,
    }));
  }

  async get(caller: CallerContext, id: string): Promise<DealJson> {
    const [row] = await this.selectDeals().where(and(eq(deals.id, id), visibleTo(caller)));
    if (!row) throw notFound();
    return dealJson(row);
  }

  async list(caller: CallerContext, query: DealQueryDto): Promise<Page<DealJson>> {
    const pattern = query.q ? searchPattern(query.q) : undefined;
    const where = and(
      visibleTo(caller),
      query.stage ? eq(deals.stage, query.stage) : undefined,
      query.customer_id ? eq(deals.customerId, query.customer_id) : undefined,
      query.salesperson_id && isDirector(caller) ? eq(deals.salespersonId, query.salesperson_id) : undefined,
      pattern
        ? or(ilike(deals.title, pattern), ilike(customers.name, pattern), ilike(customers.nameBn, pattern))
        : undefined,
    );
    const sort = orderBy(
      query.sort,
      {
        created_at: deals.createdAt,
        expected_amount: deals.expectedAmountPoisha,
        title: deals.title,
        stage: deals.stage,
      },
      '-created_at',
    );
    const { limit, offset } = pageWindow(query);
    const rows = await this.selectDeals().where(where).orderBy(sort, deals.id).limit(limit).offset(offset);
    const [{ total }] = await this.db
      .select({ total: count() })
      .from(deals)
      .innerJoin(customers, eq(customers.id, deals.customerId))
      .where(where);
    return toPage(rows.map(dealJson), total, query);
  }

  async history(caller: CallerContext, id: string, query: PageQueryDto) {
    await this.findVisible(this.db, caller, id);
    return this.audit.listForDeal(id, query);
  }

  private selectDeals() {
    return this.db
      .select(DEAL_COLUMNS)
      .from(deals)
      .innerJoin(customers, eq(customers.id, deals.customerId))
      .innerJoin(salesperson, eq(salesperson.id, deals.salespersonId))
      .$dynamic();
  }
}
