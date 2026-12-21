import { count, eq } from 'drizzle-orm';
import { deals, quotations, users } from '../../src/database/schema';
import { seed } from '../../src/database/seed';
import { createTestApp, TestApp } from '../support/test-app';

describe('Demo data', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('fills an empty database once with every stage and status', async () => {
    const first = await seed(t.db, 'demo-password-1', '2026-12-01', new Date('2026-12-01T05:00:00.000Z'));
    expect(first).toEqual({ seeded: true, users: 4 });
    const stages = new Set((await t.db.select({ stage: deals.stage }).from(deals)).map((row) => row.stage));
    const statuses = new Set(
      (await t.db.select({ status: quotations.status }).from(quotations)).map((row) => row.status),
    );
    expect([...stages].sort()).toEqual(['lost', 'new', 'proposal', 'qualified', 'won']);
    expect(statuses.size).toBe(8);
    const login = await t.http
      .post('/api/v1/auth/login')
      .send({ email: 'tanvir@acme-furniture.example', password: 'demo-password-1' });
    expect(login.status).toBe(200);
    const second = await seed(t.db, 'demo-password-1', '2026-12-01', new Date());
    expect(second.seeded).toBe(false);
    const [{ total }] = await t.db.select({ total: count() }).from(users).where(eq(users.role, 'sales_director'));
    expect(total).toBe(1);
  });
});
