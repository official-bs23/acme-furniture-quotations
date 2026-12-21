import { eq } from 'drizzle-orm';
import { auditEvents, deals, quotations } from '../../src/database/schema';
import { ExpiryService } from '../../src/quotations/expiry.service';
import { api, createDeal, createProduct, createUser, sentQuotation, StaffUser } from '../support/builders';
import { createTestApp, DEFAULT_NOW, TestApp } from '../support/test-app';

describe('Epics F and G: validity and monthly numbers', () => {
  let t: TestApp;
  let tanvir: StaffUser;
  let nusrat: StaffUser;
  let sofaId: string;

  beforeAll(async () => {
    t = await createTestApp();
    tanvir = await createUser(t, 'salesperson');
    nusrat = await createUser(t, 'sales_director');
    sofaId = (await createProduct(t, 60_000)).id;
  });
  afterAll(() => t.close());
  beforeEach(() => t.clock.set(DEFAULT_NOW));

  const sendOne = () => sentQuotation(t, tanvir, [{ product_id: sofaId, quantity: 1 }]);
  const statusOf = async (id: string) => (await t.db.select().from(quotations).where(eq(quotations.id, id)))[0].status;

  describe('Story F1: quotations are valid for 15 days', () => {
    it('sets valid until to 15 days after the Dhaka send date', async () => {
      t.clock.set('2026-11-30T19:00:00.000Z');
      const { id } = await sendOne();
      expect((await api(t, tanvir).get(`/api/v1/quotations/${id}`)).body.valid_until).toBe('2026-12-16');
    });

    it('accepts on the last valid day', async () => {
      const { id } = await sendOne();
      t.clock.set('2026-12-16T17:59:00.000Z');
      const res = await api(t, tanvir).act(id, 'accept');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('accepted');
    });

    it('refuses acceptance after 15 days as expired', async () => {
      const { id } = await sendOne();
      t.clock.set('2026-12-16T18:00:00.000Z');
      const res = await api(t, tanvir).act(id, 'accept');
      expect(res.status).toBe(409);
      expect(res.body.code).toBe('QUOTATION_EXPIRED');
      expect(await statusOf(id)).toBe('expired');
    });

    it('marks an overdue quotation expired when it is read', async () => {
      const { id, dealId } = await sendOne();
      t.clock.set('2026-12-20T05:00:00.000Z');
      expect((await api(t, tanvir).get(`/api/v1/quotations/${id}`)).body.status).toBe('expired');
      const history = await api(t, tanvir).get(`/api/v1/deals/${dealId}/history`);
      expect(history.body.data[0]).toMatchObject({
        entity_id: id,
        action: 'expired',
        actor: null,
        before: { status: 'sent' },
      });
    });

    it('daily sweep expires overdue quotations', async () => {
      const ids = [(await sendOne()).id, (await sendOne()).id, (await sendOne()).id];
      t.clock.set('2026-12-21T18:05:00.000Z');
      const fresh = await sendOne();
      expect(await t.get(ExpiryService).sweep()).toBeGreaterThanOrEqual(3);
      expect(await Promise.all(ids.map(statusOf))).toEqual(['expired', 'expired', 'expired']);
      expect(await statusOf(fresh.id)).toBe('sent');
    });
  });

  describe('Story G1: monthly numbers', () => {
    let reportApp: TestApp;
    let director: StaffUser;

    beforeAll(async () => {
      reportApp = await createTestApp('2026-12-10T05:00:00.000Z');
      director = await createUser(reportApp, 'sales_director');
      const seller = await createUser(reportApp, 'salesperson');
      const product = await createProduct(reportApp, 60_000);
      for (let n = 0; n < 18; n += 1) {
        const { id, dealId } = await sentQuotation(reportApp, seller, [{ product_id: product.id, quantity: 1 }]);
        if (n < 7) await api(reportApp, seller).act(id, 'accept');
        if (n === 0)
          await reportApp.db
            .update(deals)
            .set({ wonAt: new Date('2026-11-30T18:30:00.000Z') })
            .where(eq(deals.id, dealId));
      }
      const november = await createDeal(reportApp, seller);
      await reportApp.db
        .update(deals)
        .set({ stage: 'won', wonAmountPoisha: 100, wonAt: new Date('2026-11-30T17:59:00.000Z') })
        .where(eq(deals.id, november.id));
    });
    afterAll(() => reportApp.close());

    const monthly = (query = '', user = director) =>
      reportApp.http.get(`/api/v1/reports/monthly${query}`).set(user.auth);

    it('counts deals won this month and their total', async () => {
      const res = await monthly('?month=2026-12');
      expect(res.body).toMatchObject({ month: '2026-12', deals_won: 7, won_total: '420000.00', currency: 'BDT' });
    });

    it('counts accepted of sent quotations', async () => {
      const res = await monthly();
      expect(res.body).toMatchObject({ month: '2026-12', quotations_sent: 18, quotations_accepted: 7 });
    });

    it('uses Dhaka month boundaries', async () => {
      const november = await monthly('?month=2026-11');
      expect(november.body).toMatchObject({ deals_won: 1, won_total: '1.00', quotations_sent: 0 });
      expect((await monthly('?month=2026-12')).body.deals_won).toBe(7);
    });

    it('a salesperson gets 403 for monthly numbers', async () => {
      const seller = await createUser(reportApp, 'salesperson');
      expect((await monthly('', seller)).status).toBe(403);
    });

    it('rejects an invalid month with 422', async () => {
      const res = await monthly('?month=2026-13');
      expect(res.status).toBe(422);
      expect(res.body.errors).toEqual([expect.objectContaining({ field: 'month' })]);
    });
  });

  it('keeps the system actor out of the expiry history actor', async () => {
    const [row] = await t.db.select().from(auditEvents).where(eq(auditEvents.action, 'expired')).limit(1);
    expect(row.actorId).toBeNull();
    expect(nusrat.caller.role).toBe('sales_director');
  });
});
