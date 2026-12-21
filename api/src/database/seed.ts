import argon2 from 'argon2';
import { count, eq } from 'drizzle-orm';
import { addDays, dhakaStartOfDay, IsoDate } from '../common/dates';
import { Database, Transaction } from './database';
import {
  auditEvents,
  customers,
  deals,
  DealStage,
  products,
  quotationLines,
  quotations,
  QuotationStatus,
  users,
} from './schema';

/** Invented demo data only: no real people, shops, phone numbers or addresses. */
const STAFF = [
  { email: 'nusrat@acme-furniture.example', fullName: 'Nusrat Jahan', role: 'sales_director' as const },
  { email: 'tanvir@acme-furniture.example', fullName: 'Tanvir Ahmed', role: 'salesperson' as const },
  { email: 'rina@acme-furniture.example', fullName: 'Rina Akter', role: 'salesperson' as const },
  { email: 'karim@acme-furniture.example', fullName: 'Karim Uddin', role: 'salesperson' as const },
];

const CUSTOMERS = [
  { name: 'Mr Hasan', nameBn: 'মোঃ হাসান' },
  { name: 'Shirin Sultana', nameBn: 'শিরিন সুলতানা' },
  { name: 'Green Leaf Cafe (demo)', nameBn: null },
  { name: 'Abdur Rahman', nameBn: 'আব্দুর রহমান' },
  { name: 'Bright Smile Dental (demo)', nameBn: null },
  { name: 'Farzana Haque', nameBn: 'ফারজানা হক' },
  { name: 'Mahmud Ali', nameBn: null },
  { name: 'Sunrise School (demo)', nameBn: 'সানরাইজ স্কুল' },
];

/** Prices in taka. */
const PRODUCTS = [
  { sku: 'SOF-001', name: 'Three-seat sofa', nameBn: 'তিন আসনের সোফা', taka: 60_000 },
  { sku: 'SOF-002', name: 'Two-seat sofa', nameBn: 'দুই আসনের সোফা', taka: 42_000 },
  { sku: 'CUS-001', name: 'Cushion', nameBn: 'কুশন', taka: 1_500 },
  { sku: 'DIN-001', name: 'Dining table, six seats', nameBn: 'ছয় আসনের ডাইনিং টেবিল', taka: 55_000 },
  { sku: 'CHR-001', name: 'Dining chair', nameBn: 'ডাইনিং চেয়ার', taka: 6_500 },
  { sku: 'BED-001', name: 'King-size bed', nameBn: 'কিং সাইজ খাট', taka: 75_000 },
  { sku: 'WRD-001', name: 'Three-door wardrobe', nameBn: 'তিন দরজার আলমারি', taka: 68_000 },
  { sku: 'DSK-001', name: 'Office desk', nameBn: 'অফিস ডেস্ক', taka: 18_000 },
  { sku: 'CHR-002', name: 'Office chair', nameBn: 'অফিস চেয়ার', taka: 9_500 },
  { sku: 'SHF-001', name: 'Bookshelf', nameBn: 'বইয়ের তাক', taka: 14_000 },
  { sku: 'TBL-001', name: 'Coffee table', nameBn: 'কফি টেবিল', taka: 12_000 },
  { sku: 'STL-001', name: 'Classroom bench (discontinued)', nameBn: null, taka: 4_000, inactive: true },
];

interface DemoQuotation {
  status: QuotationStatus;
  /** Product index and quantity. */
  lines: [number, number][];
  /** Days before today it was sent, when it was sent. */
  sentDaysAgo?: number;
}

interface DemoDeal {
  title: string;
  customer: number;
  salesperson: number;
  stage: DealStage;
  expectedTaka: number;
  quotations: DemoQuotation[];
  lostReason?: string;
}

/** Deals in every stage and quotations in every status, including a large one waiting and one about to expire. */
const DEALS: DemoDeal[] = [
  { title: 'Sofa set for new flat', customer: 0, salesperson: 1, stage: 'new', expectedTaka: 80_000, quotations: [] },
  {
    title: 'Dining room for family home',
    customer: 1,
    salesperson: 1,
    stage: 'qualified',
    expectedTaka: 95_000,
    quotations: [
      {
        status: 'draft',
        lines: [
          [3, 1],
          [4, 6],
        ],
      },
    ],
  },
  {
    title: 'Bedroom furniture',
    customer: 3,
    salesperson: 1,
    stage: 'proposal',
    expectedTaka: 150_000,
    quotations: [
      {
        status: 'pending_approval',
        lines: [
          [5, 1],
          [6, 1],
        ],
      },
    ],
  },
  {
    title: 'Cafe seating',
    customer: 2,
    salesperson: 1,
    stage: 'proposal',
    expectedTaka: 60_000,
    quotations: [
      {
        status: 'rejected',
        lines: [
          [1, 1],
          [10, 2],
        ],
        sentDaysAgo: 10,
      },
      {
        status: 'sent',
        lines: [
          [1, 1],
          [10, 1],
        ],
        sentDaysAgo: 13,
      },
    ],
  },
  {
    title: 'Clinic waiting room',
    customer: 4,
    salesperson: 2,
    stage: 'proposal',
    expectedTaka: 130_000,
    quotations: [
      {
        status: 'approved',
        lines: [
          [0, 2],
          [2, 4],
        ],
      },
    ],
  },
  {
    title: 'Living room refresh',
    customer: 5,
    salesperson: 2,
    stage: 'won',
    expectedTaka: 65_000,
    quotations: [
      {
        status: 'accepted',
        lines: [
          [0, 1],
          [2, 2],
        ],
        sentDaysAgo: 3,
      },
    ],
  },
  {
    title: 'Study corner',
    customer: 6,
    salesperson: 3,
    stage: 'lost',
    expectedTaka: 40_000,
    lostReason: 'Bought from another shop',
    quotations: [
      {
        status: 'expired',
        lines: [
          [7, 1],
          [8, 1],
        ],
        sentDaysAgo: 20,
      },
      {
        status: 'cancelled',
        lines: [
          [7, 1],
          [8, 1],
          [9, 1],
        ],
      },
    ],
  },
  {
    title: 'Library shelves',
    customer: 7,
    salesperson: 3,
    stage: 'qualified',
    expectedTaka: 70_000,
    quotations: [],
  },
];

const POISHA = 100;

export interface SeedResult {
  seeded: boolean;
  users: number;
}

/** Fills an empty database with demo data dated around `today` (Dhaka). Does nothing if data exists. */
export async function seed(db: Database, password: string, today: IsoDate, now: Date): Promise<SeedResult> {
  const [{ total }] = await db.select({ total: count() }).from(users);
  if (total > 0) return { seeded: false, users: total };
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  await db.transaction(async (tx) => {
    const staff = await tx
      .insert(users)
      .values(STAFF.map((person) => ({ ...person, passwordHash })))
      .returning();
    const customerRows = await tx
      .insert(customers)
      .values(CUSTOMERS.map((customer, n) => ({ ...customer, phone: `+88017000000${n + 10}`, createdBy: staff[1].id })))
      .returning();
    const productRows = await tx
      .insert(products)
      .values(
        PRODUCTS.map(({ taka, inactive, ...product }) => ({
          ...product,
          unitPricePoisha: taka * POISHA,
          isActive: !inactive,
        })),
      )
      .returning();
    const ids = {
      staff: staff.map((row) => row.id),
      customers: customerRows.map((row) => row.id),
      products: productRows,
    };
    for (const demo of DEALS) await insertDeal(tx, demo, ids, today, now);
  });
  return { seeded: true, users: STAFF.length };
}

type ProductRow = typeof products.$inferSelect;
type Ids = { staff: string[]; customers: string[]; products: ProductRow[] };

async function insertDeal(tx: Transaction, demo: DemoDeal, ids: Ids, today: IsoDate, now: Date): Promise<void> {
  const salespersonId = ids.staff[demo.salesperson];
  const [deal] = await tx
    .insert(deals)
    .values({
      title: demo.title,
      customerId: ids.customers[demo.customer],
      salespersonId,
      stage: demo.stage,
      expectedAmountPoisha: demo.expectedTaka * POISHA,
      lostReason: demo.lostReason ?? null,
      lostAt: demo.stage === 'lost' ? now : null,
    })
    .returning();
  await tx.insert(auditEvents).values({
    entityType: 'deal',
    entityId: deal.id,
    dealId: deal.id,
    action: 'created',
    after: { title: deal.title, stage: 'new' },
    actorId: salespersonId,
    occurredAt: now,
  });
  for (const [index, demoQuotation] of demo.quotations.entries()) {
    const quotationId = await insertQuotation(tx, deal.id, index + 1, demoQuotation, ids, today, now);
    if (demoQuotation.status !== 'accepted') continue;
    const [accepted] = await tx.select().from(quotations).where(eq(quotations.id, quotationId));
    await tx
      .update(deals)
      .set({ wonQuotationId: quotationId, wonAmountPoisha: accepted.totalPoisha, wonAt: now })
      .where(eq(deals.id, deal.id));
  }
}

async function insertQuotation(
  tx: Transaction,
  dealId: string,
  version: number,
  demo: DemoQuotation,
  ids: Ids,
  today: IsoDate,
  now: Date,
): Promise<string> {
  const lines = demo.lines.map(([product, quantity], n) => {
    const row = ids.products[product];
    return {
      position: n + 1,
      productId: row.id,
      productName: row.name,
      unitPricePoisha: row.unitPricePoisha,
      quantity,
      lineTotalPoisha: row.unitPricePoisha * quantity,
    };
  });
  const totalPoisha = lines.reduce((sum, line) => sum + line.lineTotalPoisha, 0);
  const sentOn = demo.sentDaysAgo === undefined ? null : addDays(today, -demo.sentDaysAgo);
  const needsApproval = totalPoisha > 100_000 * POISHA;
  const approved = needsApproval && ['approved', 'sent', 'accepted'].includes(demo.status);
  const [row] = await tx
    .insert(quotations)
    .values({
      dealId,
      version,
      status: demo.status,
      totalPoisha,
      needsApproval,
      approvedBy: approved ? ids.staff[0] : null,
      approvedAt: approved ? now : null,
      sentAt: sentOn ? new Date(dhakaStartOfDay(sentOn).getTime() + 11 * 3_600_000) : null,
      validUntil: sentOn ? addDays(sentOn, 15) : null,
      acceptedAt: demo.status === 'accepted' ? now : null,
      rejectedAt: demo.status === 'rejected' ? now : null,
      rejectionReason: demo.status === 'rejected' ? 'Too costly' : null,
      cancelledAt: demo.status === 'cancelled' ? now : null,
    })
    .returning();
  await tx.insert(quotationLines).values(lines.map((line) => ({ ...line, quotationId: row.id })));
  await tx.insert(auditEvents).values({
    entityType: 'quotation',
    entityId: row.id,
    dealId,
    action: 'created',
    after: { version, status: demo.status },
    actorId: null,
    occurredAt: now,
  });
  return row.id;
}
