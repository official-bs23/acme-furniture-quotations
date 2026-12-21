import { Inject, Injectable } from '@nestjs/common';
import { asc, count, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { fromPoisha } from '../common/money';
import { Page, PageQueryDto, pageWindow, toPage } from '../common/pagination';
import { DATABASE, Database } from '../database/database';
import { customers, deals, quotations, users } from '../database/schema';

const salesperson = alias(users, 'salesperson');

/** The director's queue: quotations waiting for approval, oldest first. */
@Injectable()
export class ApprovalsService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async queue(query: PageQueryDto): Promise<Page<ApprovalItem>> {
    const waiting = eq(quotations.status, 'pending_approval');
    const { limit, offset } = pageWindow(query);
    const rows = await this.db
      .select({
        id: quotations.id,
        version: quotations.version,
        totalPoisha: quotations.totalPoisha,
        updatedAt: quotations.updatedAt,
        dealId: deals.id,
        dealTitle: deals.title,
        customerName: customers.name,
        salespersonName: salesperson.fullName,
      })
      .from(quotations)
      .innerJoin(deals, eq(deals.id, quotations.dealId))
      .innerJoin(customers, eq(customers.id, deals.customerId))
      .innerJoin(salesperson, eq(salesperson.id, deals.salespersonId))
      .where(waiting)
      .orderBy(asc(quotations.updatedAt), asc(quotations.id))
      .limit(limit)
      .offset(offset);
    const [{ total }] = await this.db.select({ total: count() }).from(quotations).where(waiting);
    return toPage(
      rows.map((row) => ({
        quotation_id: row.id,
        version: row.version,
        total: fromPoisha(row.totalPoisha),
        currency: 'BDT',
        deal: { id: row.dealId, title: row.dealTitle },
        customer_name: row.customerName,
        salesperson_name: row.salespersonName,
        submitted_at: row.updatedAt,
      })),
      total,
      query,
    );
  }
}

export interface ApprovalItem {
  quotation_id: string;
  version: number;
  total: string;
  currency: string;
  deal: { id: string; title: string };
  customer_name: string;
  salesperson_name: string;
  submitted_at: Date;
}
