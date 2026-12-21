import { and, eq, sql } from 'drizzle-orm';
import { auditEvents, deals, quotations } from '../../src/database/schema';
import { DealsService } from '../../src/deals/deals.service';
import { api, createDeal, createProduct, createUser, sentQuotation, StaffUser } from '../support/builders';
import { createTestApp, TestApp } from '../support/test-app';

describe('Epic H: winning, losing and history', () => {
  let t: TestApp;
  let tanvir: StaffUser;
  let nusrat: StaffUser;
  let sofaId: string;
  let chairId: string;

  beforeAll(async () => {
    t = await createTestApp();
    tanvir = await createUser(t, 'salesperson', 'Tanvir Ahmed');
    nusrat = await createUser(t, 'sales_director', 'Nusrat Jahan');
    sofaId = (await createProduct(t, 60_000)).id;
    chairId = (await createProduct(t, 6_500)).id;
  });
  afterAll(() => t.close());

  const sofa = () => [{ product_id: sofaId, quantity: 1 }];
  const twoVersions = async () => {
    const v1 = await sentQuotation(t, tanvir, sofa());
    const v2 = await sentQuotation(t, tanvir, [{ product_id: chairId, quantity: 4 }], v1.dealId);
    return { dealId: v1.dealId, v1: v1.id, v2: v2.id };
  };
  const statuses = async (dealId: string) =>
    (await t.db.select().from(quotations).where(eq(quotations.dealId, dealId)).orderBy(quotations.version)).map(
      (q) => q.status,
    );
  const dealOf = async (id: string) => (await t.db.select().from(deals).where(eq(deals.id, id)))[0];

  describe('Story H1: win a deal by acceptance', () => {
    it('accepting makes the deal won and cancels other open quotations', async () => {
      const { dealId, v2 } = await twoVersions();
      const draft = await api(t, tanvir).quote(dealId, sofa());
      const res = await api(t, tanvir).act(v2, 'accept');
      expect(res.body.status).toBe('accepted');
      expect(await statuses(dealId)).toEqual(['cancelled', 'accepted', 'cancelled']);
      const deal = await api(t, tanvir).get(`/api/v1/deals/${dealId}`);
      expect(deal.body).toMatchObject({ stage: 'won', won_quotation_id: v2, won_amount: '26000.00' });
      expect(draft.body.status).toBe('draft');
    });

    it('keeps rejected and expired versions unchanged on acceptance', async () => {
      const { dealId, v1, v2 } = await twoVersions();
      await api(t, tanvir).act(v1, 'reject', { reason: 'Too costly' });
      await api(t, tanvir).act(v2, 'accept');
      expect(await statuses(dealId)).toEqual(['rejected', 'accepted']);
    });

    it('rolls back everything when a step of acceptance fails', async () => {
      const { dealId, v1, v2 } = await twoVersions();
      const spy = jest
        .spyOn(t.get(DealsService), 'cancelOpenQuotations')
        .mockRejectedValueOnce(new Error('forced failure'));
      const res = await api(t, tanvir).act(v2, 'accept');
      spy.mockRestore();
      expect(res.status).toBe(500);
      expect(res.body.code).toBe('INTERNAL_ERROR');
      expect(await statuses(dealId)).toEqual(['sent', 'sent']);
      expect((await dealOf(dealId)).stage).toBe('proposal');
      const won = await t.db
        .select()
        .from(auditEvents)
        .where(and(eq(auditEvents.dealId, dealId), eq(auditEvents.action, 'won')));
      expect(won).toHaveLength(0);
      expect((await api(t, tanvir).act(v1, 'accept')).status).toBe(200);
    });

    it('two simultaneous acceptances win only once', async () => {
      const { dealId, v1, v2 } = await twoVersions();
      const results = await Promise.all([api(t, tanvir).act(v1, 'accept'), api(t, tanvir).act(v2, 'accept')]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      const deal = await dealOf(dealId);
      expect(deal.stage).toBe('won');
      expect((await statuses(dealId)).filter((s) => s === 'accepted')).toHaveLength(1);
    });
  });

  describe('Story H2: close a deal by hand', () => {
    it('refuses to set a deal to won by hand', async () => {
      const deal = await createDeal(t, tanvir);
      const res = await t.http.patch(`/api/v1/deals/${deal.id}`).set(tanvir.auth).send({ stage: 'won' });
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('WON_ONLY_BY_ACCEPTANCE');
      const moved = await t.http
        .patch(`/api/v1/deals/${deal.id}`)
        .set(tanvir.auth)
        .send({ stage: 'qualified', title: 'Renamed', expected_amount: '90000.00' });
      expect(moved.body).toMatchObject({ stage: 'qualified', title: 'Renamed', expected_amount: '90000.00' });
    });

    it('marks a deal lost with a reason and cancels open quotations', async () => {
      const { dealId, id } = await sentQuotation(t, tanvir, sofa());
      const res = await t.http
        .post(`/api/v1/deals/${dealId}/lose`)
        .set(tanvir.auth)
        .send({ reason: 'Bought elsewhere' });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ stage: 'lost', lost_reason: 'Bought elsewhere' });
      expect((await api(t, tanvir).get(`/api/v1/quotations/${id}`)).body.status).toBe('cancelled');
    });

    it('refuses lost without a reason', async () => {
      const deal = await createDeal(t, tanvir);
      for (const body of [{}, { reason: 'no' }]) {
        const res = await t.http.post(`/api/v1/deals/${deal.id}/lose`).set(tanvir.auth).send(body);
        expect(res.status).toBe(422);
        expect(res.body.errors[0].field).toBe('reason');
      }
    });

    it('refuses to change a closed deal', async () => {
      const { dealId, id } = await sentQuotation(t, tanvir, sofa());
      await api(t, tanvir).act(id, 'accept');
      const lose = await t.http.post(`/api/v1/deals/${dealId}/lose`).set(tanvir.auth).send({ reason: 'Changed mind' });
      const stage = await t.http.patch(`/api/v1/deals/${dealId}`).set(tanvir.auth).send({ stage: 'new' });
      const title = await t.http.patch(`/api/v1/deals/${dealId}`).set(tanvir.auth).send({ title: 'New title' });
      expect([lose.body.code, stage.body.code, title.body.code]).toEqual(['DEAL_CLOSED', 'DEAL_CLOSED', 'DEAL_CLOSED']);
      expect(lose.status).toBe(409);
    });
  });

  describe('Story H3: history of every change', () => {
    it('records who and when for every change', async () => {
      const { dealId, id } = await sentQuotation(t, tanvir, sofa());
      const history = await api(t, nusrat).get(`/api/v1/deals/${dealId}/history`);
      const sent = history.body.data.find((e: { action: string }) => e.action === 'sent');
      expect(sent).toMatchObject({
        entity_type: 'quotation',
        entity_id: id,
        before: expect.objectContaining({ status: 'draft' }),
        after: expect.objectContaining({ status: 'sent', valid_until: '2026-12-16' }),
        actor: { id: tanvir.id, full_name: 'Tanvir Ahmed' },
        occurred_at: '2026-12-01T05:00:00.000Z',
      });
    });

    it('records price changes in the history', async () => {
      const product = await createProduct(t, 14_000);
      await t.http.patch(`/api/v1/products/${product.id}`).set(nusrat.auth).send({ unit_price: '15000.00' });
      const [row] = await t.db
        .select()
        .from(auditEvents)
        .where(and(eq(auditEvents.entityId, product.id), eq(auditEvents.action, 'price_changed')));
      expect(row).toMatchObject({
        actorId: nusrat.id,
        before: expect.objectContaining({ unit_price: '14000.00' }),
        after: expect.objectContaining({ unit_price: '15000.00' }),
      });
      expect(row.occurredAt.toISOString()).toBe('2026-12-01T05:00:00.000Z');
    });

    it('audit rows cannot be updated or deleted', async () => {
      const [row] = await t.db.select().from(auditEvents).limit(1);
      await expect(
        t.db.execute(sql`update audit_events set action = 'changed' where id = ${row.id}`),
      ).rejects.toMatchObject({ cause: expect.objectContaining({ message: expect.stringMatching(/append-only/) }) });
      await expect(t.db.execute(sql`delete from audit_events where id = ${row.id}`)).rejects.toMatchObject({
        cause: expect.objectContaining({ message: expect.stringMatching(/append-only/) }),
      });
    });

    it("lists a deal's history newest first", async () => {
      const { dealId, id } = await sentQuotation(t, tanvir, sofa());
      t.clock.set('2026-12-02T05:00:00.000Z');
      await api(t, tanvir).act(id, 'reject');
      t.clock.set('2026-12-01T05:00:00.000Z');
      const page = await api(t, tanvir).get(`/api/v1/deals/${dealId}/history?per_page=2`);
      expect(page.body.data[0].action).toBe('rejected');
      expect(page.body.data).toHaveLength(2);
      expect(page.body.meta.total).toBeGreaterThan(2);
      const times = page.body.data.map((e: { occurred_at: string }) => e.occurred_at);
      expect([...times].sort().reverse()).toEqual(times);
    });
  });
});
