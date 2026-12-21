import argon2 from 'argon2';
import { CallerContext, Role } from '../../src/common/caller-context';
import { customers, deals, products, users } from '../../src/database/schema';
import { TestApp } from './test-app';

export const TEST_PASSWORD = 'correct-horse-battery-staple';
let passwordHash: Promise<string> | undefined;
const hashOnce = () => (passwordHash ??= argon2.hash(TEST_PASSWORD, { type: argon2.argon2id }));

let sequence = 0;
const next = () => {
  sequence += 1;
  return sequence;
};

export interface StaffUser {
  id: string;
  email: string;
  token: string;
  caller: CallerContext;
  auth: { Authorization: string };
}

export async function createUser(t: TestApp, role: Role, fullName = `Person ${next()}`): Promise<StaffUser> {
  const email = `${role}.${next()}@example.test`;
  const [user] = await t.db
    .insert(users)
    .values({ email, passwordHash: await hashOnce(), fullName, role })
    .returning();
  const caller: CallerContext = { userId: user.id, role };
  const token = t.tokenFor(caller);
  return { id: user.id, email, token, caller, auth: { Authorization: `Bearer ${token}` } };
}

export async function createCustomer(
  t: TestApp,
  createdBy: string,
  name = `Customer ${next()}`,
  nameBn: string | null = null,
) {
  const [row] = await t.db
    .insert(customers)
    .values({ name, nameBn, phone: `+8801711${String(next()).padStart(6, '0')}`, createdBy })
    .returning();
  return row;
}

/** A product at a price in taka. */
export async function createProduct(t: TestApp, taka: number, name = `Product ${next()}`, isActive = true) {
  const [row] = await t.db
    .insert(products)
    .values({ sku: `SKU-${next()}`, name, unitPricePoisha: taka * 100, isActive })
    .returning();
  return row;
}

export async function createDeal(
  t: TestApp,
  salesperson: StaffUser,
  options: { customerId?: string; title?: string } = {},
) {
  const customerId = options.customerId ?? (await createCustomer(t, salesperson.id)).id;
  const [row] = await t.db
    .insert(deals)
    .values({
      customerId,
      salespersonId: salesperson.id,
      title: options.title ?? `Deal ${next()}`,
      expectedAmountPoisha: 8_000_000,
    })
    .returning();
  return row;
}

export type Line = { product_id: string; quantity: number };

/** Helpers that call the API the way the screen does. */
export function api(t: TestApp, user: StaffUser) {
  return {
    quote: (dealId: string, lines: Line[]) =>
      t.http.post(`/api/v1/deals/${dealId}/quotations`).set(user.auth).send({ lines }),
    act: (id: string, action: string, body: object = {}) =>
      t.http.post(`/api/v1/quotations/${id}/${action}`).set(user.auth).send(body),
    get: (path: string) => t.http.get(path).set(user.auth),
  };
}

/** A deal with a sent quotation of the given lines; returns the deal and the quotation id. */
export async function sentQuotation(t: TestApp, salesperson: StaffUser, lines: Line[], dealId?: string) {
  const deal = dealId ?? (await createDeal(t, salesperson)).id;
  const created = await api(t, salesperson).quote(deal, lines);
  if (created.status !== 201) throw new Error(`quote failed: ${JSON.stringify(created.body)}`);
  const sent = await api(t, salesperson).act(created.body.id, 'send');
  if (sent.status !== 200) throw new Error(`send failed: ${JSON.stringify(sent.body)}`);
  return { dealId: deal, id: created.body.id as string };
}
