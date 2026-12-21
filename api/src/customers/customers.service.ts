import { Inject, Injectable } from '@nestjs/common';
import { count, eq, ilike, or, SQL } from 'drizzle-orm';
import { CallerContext } from '../common/caller-context';
import { notFound } from '../common/errors';
import { orderBy, Page, pageWindow, searchPattern, toPage } from '../common/pagination';
import { AuditService } from '../audit/audit.service';
import { DATABASE, Database } from '../database/database';
import { customers } from '../database/schema';
import { CreateCustomerDto, CustomerQueryDto, UpdateCustomerDto } from './customers.dto';

type CustomerRow = typeof customers.$inferSelect;

export function customerJson(row: CustomerRow) {
  return {
    id: row.id,
    name: row.name,
    name_bn: row.nameBn,
    phone: row.phone,
    email: row.email,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export type CustomerJson = ReturnType<typeof customerJson>;

/** Customers are shared by the sales team: salespeople add and edit them, the director reads them. */
@Injectable()
export class CustomersService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly audit: AuditService,
  ) {}

  async create(caller: CallerContext, dto: CreateCustomerDto): Promise<CustomerJson> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(customers)
        .values({
          name: dto.name,
          nameBn: dto.name_bn ?? null,
          phone: dto.phone,
          email: dto.email ?? null,
          createdBy: caller.userId,
        })
        .returning();
      await this.audit.record(tx, [
        {
          entityType: 'customer',
          entityId: row.id,
          action: 'created',
          after: customerJson(row),
          actorId: caller.userId,
        },
      ]);
      return customerJson(row);
    });
  }

  async update(caller: CallerContext, id: string, dto: UpdateCustomerDto): Promise<CustomerJson> {
    return this.db.transaction(async (tx) => {
      const [before] = await tx.select().from(customers).where(eq(customers.id, id)).for('update');
      if (!before) throw notFound();
      const [row] = await tx
        .update(customers)
        .set({ name: dto.name, nameBn: dto.name_bn, phone: dto.phone, email: dto.email })
        .where(eq(customers.id, id))
        .returning();
      await this.audit.record(tx, [
        {
          entityType: 'customer',
          entityId: id,
          action: 'updated',
          before: customerJson(before),
          after: customerJson(row),
          actorId: caller.userId,
        },
      ]);
      return customerJson(row);
    });
  }

  async get(id: string): Promise<CustomerJson> {
    const [row] = await this.db.select().from(customers).where(eq(customers.id, id));
    if (!row) throw notFound();
    return customerJson(row);
  }

  async list(query: CustomerQueryDto): Promise<Page<CustomerJson>> {
    const where: SQL | undefined = query.q
      ? or(ilike(customers.name, searchPattern(query.q)), ilike(customers.nameBn, searchPattern(query.q)))
      : undefined;
    const sort = orderBy(query.sort, { name: customers.name, created_at: customers.createdAt }, 'name');
    const { limit, offset } = pageWindow(query);
    const rows = await this.db.select().from(customers).where(where).orderBy(sort).limit(limit).offset(offset);
    const [{ total }] = await this.db.select({ total: count() }).from(customers).where(where);
    return toPage(rows.map(customerJson), total, query);
  }
}
