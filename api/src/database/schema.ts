import {
  AnyPgColumn,
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { uuidv7 } from '../common/ids';

const id = () =>
  uuid('id')
    .primaryKey()
    .$defaultFn(() => uuidv7());
const createdAt = () => timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow();
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true, mode: 'date' })
    .notNull()
    .defaultNow()
    .$onUpdateFn(() => new Date());
const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const poisha = (name: string) => bigint(name, { mode: 'number' });

export const ROLE_VALUES = ['salesperson', 'sales_director'] as const;
export const DEAL_STAGES = ['new', 'qualified', 'proposal', 'won', 'lost'] as const;
export const QUOTATION_STATUSES = [
  'draft',
  'pending_approval',
  'approved',
  'sent',
  'accepted',
  'rejected',
  'expired',
  'cancelled',
] as const;
export type DealStage = (typeof DEAL_STAGES)[number];
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];

const inList = (column: string, values: readonly string[]) =>
  sql.raw(`${column} in (${values.map((value) => `'${value}'`).join(', ')})`);

export const users = pgTable('users', {
  id: id(),
  email: text('email').notNull().unique('uq_users_email'),
  passwordHash: text('password_hash').notNull(),
  fullName: text('full_name').notNull(),
  role: text('role', { enum: ROLE_VALUES }).notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    familyId: uuid('family_id').notNull(),
    tokenHash: text('token_hash').notNull().unique('uq_refresh_tokens_token_hash'),
    expiresAt: instant('expires_at').notNull(),
    revokedAt: instant('revoked_at'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('idx_refresh_tokens_family_id').on(table.familyId)],
);

export const customers = pgTable(
  'customers',
  {
    id: id(),
    name: text('name').notNull(),
    nameBn: text('name_bn'),
    phone: text('phone').notNull(),
    email: text('email'),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('idx_customers_name').on(table.name)],
);

export const products = pgTable(
  'products',
  {
    id: id(),
    sku: text('sku').notNull().unique('uq_products_sku'),
    name: text('name').notNull(),
    nameBn: text('name_bn'),
    unitPricePoisha: poisha('unit_price_poisha').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [check('ck_products_unit_price_positive', sql`${table.unitPricePoisha} > 0`)],
);

export const deals = pgTable(
  'deals',
  {
    id: id(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id),
    salespersonId: uuid('salesperson_id')
      .notNull()
      .references(() => users.id),
    title: text('title').notNull(),
    expectedAmountPoisha: poisha('expected_amount_poisha').notNull(),
    stage: text('stage', { enum: DEAL_STAGES }).notNull().default('new'),
    lostReason: text('lost_reason'),
    lostAt: instant('lost_at'),
    wonQuotationId: uuid('won_quotation_id').references((): AnyPgColumn => quotations.id),
    wonAmountPoisha: poisha('won_amount_poisha'),
    wonAt: instant('won_at'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('idx_deals_salesperson_id_stage').on(table.salespersonId, table.stage),
    index('idx_deals_customer_id').on(table.customerId),
    index('idx_deals_won_at').on(table.wonAt),
    check('ck_deals_expected_amount_positive', sql`${table.expectedAmountPoisha} > 0`),
    check('ck_deals_stage', inList('stage', DEAL_STAGES)),
  ],
);

export const quotations = pgTable(
  'quotations',
  {
    id: id(),
    dealId: uuid('deal_id')
      .notNull()
      .references(() => deals.id),
    version: integer('version').notNull(),
    status: text('status', { enum: QUOTATION_STATUSES }).notNull().default('draft'),
    totalPoisha: poisha('total_poisha').notNull().default(0),
    needsApproval: boolean('needs_approval').notNull().default(false),
    approvedBy: uuid('approved_by').references(() => users.id),
    approvedAt: instant('approved_at'),
    returnNote: text('return_note'),
    sentAt: instant('sent_at'),
    validUntil: date('valid_until', { mode: 'string' }),
    acceptedAt: instant('accepted_at'),
    rejectedAt: instant('rejected_at'),
    rejectionReason: text('rejection_reason'),
    cancelledAt: instant('cancelled_at'),
    revisedFromId: uuid('revised_from_id').references((): AnyPgColumn => quotations.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('uq_quotations_deal_id_version').on(table.dealId, table.version),
    index('idx_quotations_status_valid_until').on(table.status, table.validUntil),
    index('idx_quotations_sent_at').on(table.sentAt),
    index('idx_quotations_accepted_at').on(table.acceptedAt),
    check('ck_quotations_status', inList('status', QUOTATION_STATUSES)),
    check('ck_quotations_total_not_negative', sql`${table.totalPoisha} >= 0`),
  ],
);

export const quotationLines = pgTable(
  'quotation_lines',
  {
    id: id(),
    quotationId: uuid('quotation_id')
      .notNull()
      .references(() => quotations.id),
    position: integer('position').notNull(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id),
    productName: text('product_name').notNull(),
    unitPricePoisha: poisha('unit_price_poisha').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotalPoisha: poisha('line_total_poisha').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('idx_quotation_lines_quotation_id').on(table.quotationId),
    check('ck_quotation_lines_quantity_at_least_one', sql`${table.quantity} >= 1`),
    check('ck_quotation_lines_total', sql`${table.lineTotalPoisha} = ${table.unitPricePoisha} * ${table.quantity}`),
  ],
);

export const AUDIT_ENTITY_TYPES = ['deal', 'quotation', 'customer', 'product'] as const;
export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];

export const auditEvents = pgTable(
  'audit_events',
  {
    id: id(),
    entityType: text('entity_type', { enum: AUDIT_ENTITY_TYPES }).notNull(),
    entityId: uuid('entity_id').notNull(),
    dealId: uuid('deal_id').references(() => deals.id),
    action: text('action').notNull(),
    before: jsonb('before'),
    after: jsonb('after'),
    actorId: uuid('actor_id').references(() => users.id),
    occurredAt: instant('occurred_at').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('idx_audit_events_deal_id_occurred_at').on(table.dealId, table.occurredAt),
    index('idx_audit_events_entity').on(table.entityType, table.entityId),
  ],
);
