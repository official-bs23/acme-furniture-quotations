import { Inject, Injectable } from '@nestjs/common';
import { and, count, eq, ilike, inArray, or, SQL } from 'drizzle-orm';
import { AuditService } from '../audit/audit.service';
import { CallerContext } from '../common/caller-context';
import { conflict, isUniqueViolation, notFound } from '../common/errors';
import { fromPoisha, toPoisha } from '../common/money';
import { orderBy, Page, pageWindow, searchPattern, toPage } from '../common/pagination';
import { DATABASE, Database, Executor } from '../database/database';
import { products } from '../database/schema';
import { PriceListEntry } from '../quotations/quotation.rules';
import { CreateProductDto, ProductQueryDto, UpdateProductDto } from './products.dto';

type ProductRow = typeof products.$inferSelect;

export function productJson(row: ProductRow) {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    name_bn: row.nameBn,
    unit_price: fromPoisha(row.unitPricePoisha),
    currency: 'BDT',
    is_active: row.isActive,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export type ProductJson = ReturnType<typeof productJson>;

/** The price list. Only the director changes it; every change is kept in the history. */
@Injectable()
export class ProductsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly audit: AuditService,
  ) {}

  async create(caller: CallerContext, dto: CreateProductDto): Promise<ProductJson> {
    try {
      return await this.db.transaction(async (tx) => {
        const [row] = await tx
          .insert(products)
          .values({
            sku: dto.sku,
            name: dto.name,
            nameBn: dto.name_bn ?? null,
            unitPricePoisha: toPoisha(dto.unit_price) as number,
          })
          .returning();
        await this.audit.record(tx, [
          {
            entityType: 'product',
            entityId: row.id,
            action: 'created',
            after: productJson(row),
            actorId: caller.userId,
          },
        ]);
        return productJson(row);
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw conflict('DUPLICATE');
      throw error;
    }
  }

  async update(caller: CallerContext, id: string, dto: UpdateProductDto): Promise<ProductJson> {
    return this.db.transaction(async (tx) => {
      const [before] = await tx.select().from(products).where(eq(products.id, id)).for('update');
      if (!before) throw notFound();
      const [row] = await tx
        .update(products)
        .set({
          name: dto.name,
          nameBn: dto.name_bn,
          unitPricePoisha: dto.unit_price === undefined ? undefined : (toPoisha(dto.unit_price) as number),
          isActive: dto.is_active,
        })
        .where(eq(products.id, id))
        .returning();
      const action = row.unitPricePoisha === before.unitPricePoisha ? 'updated' : 'price_changed';
      await this.audit.record(tx, [
        {
          entityType: 'product',
          entityId: id,
          action,
          before: productJson(before),
          after: productJson(row),
          actorId: caller.userId,
        },
      ]);
      return productJson(row);
    });
  }

  async list(query: ProductQueryDto): Promise<Page<ProductJson>> {
    const pattern = query.q ? searchPattern(query.q) : undefined;
    const where = and(
      pattern
        ? or(ilike(products.sku, pattern), ilike(products.name, pattern), ilike(products.nameBn, pattern))
        : undefined,
      query.active === undefined ? undefined : eq(products.isActive, query.active),
    ) as SQL | undefined;
    const sort = orderBy(
      query.sort,
      { name: products.name, sku: products.sku, unit_price: products.unitPricePoisha },
      'name',
    );
    const { limit, offset } = pageWindow(query);
    const rows = await this.db.select().from(products).where(where).orderBy(sort).limit(limit).offset(offset);
    const [{ total }] = await this.db.select({ total: count() }).from(products).where(where);
    return toPage(rows.map(productJson), total, query);
  }

  /** Today's price list entries for the given ids, for pricing new quotation lines. */
  async priceList(executor: Executor, ids: string[]): Promise<Map<string, PriceListEntry>> {
    if (ids.length === 0) return new Map();
    const rows = await executor.select().from(products).where(inArray(products.id, ids));
    return new Map(
      rows.map((row) => [
        row.id,
        { id: row.id, name: row.name, unitPricePoisha: row.unitPricePoisha, isActive: row.isActive },
      ]),
    );
  }
}
