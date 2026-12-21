import { JwtService } from '@nestjs/jwt';
import { toClaims } from '../../src/auth/tokens';
import { api, createDeal, createProduct, createUser, sentQuotation, StaffUser } from '../support/builders';
import { createTestApp, TestApp } from '../support/test-app';

describe('Epic E: who may see and approve what', () => {
  let t: TestApp;
  let tanvir: StaffUser;
  let rina: StaffUser;
  let nusrat: StaffUser;
  let sofaId: string;
  let tableId: string;

  beforeAll(async () => {
    t = await createTestApp();
    tanvir = await createUser(t, 'salesperson');
    rina = await createUser(t, 'salesperson');
    nusrat = await createUser(t, 'sales_director');
    sofaId = (await createProduct(t, 50_000)).id;
    tableId = (await createProduct(t, 120_000)).id;
  });
  afterAll(() => t.close());

  const pending = async () => {
    const deal = await createDeal(t, tanvir);
    const draft = await api(t, tanvir).quote(deal.id, [{ product_id: tableId, quantity: 1 }]);
    await api(t, tanvir).act(draft.body.id, 'submit');
    return draft.body.id as string;
  };

  describe('Story E1: keep deals private to their salesperson', () => {
    it("hides another salesperson's deal with 404", async () => {
      const { id, dealId } = await sentQuotation(t, rina, [{ product_id: sofaId, quantity: 1 }]);
      const attempts = [
        t.http.get(`/api/v1/deals/${dealId}`),
        t.http.patch(`/api/v1/deals/${dealId}`).send({ title: 'Mine now' }),
        t.http.post(`/api/v1/deals/${dealId}/lose`).send({ reason: 'Not yours' }),
        t.http.get(`/api/v1/deals/${dealId}/quotations`),
        t.http.get(`/api/v1/deals/${dealId}/history`),
        t.http.get(`/api/v1/quotations/${id}`),
        t.http.post(`/api/v1/quotations/${id}/accept`),
        t.http.post(`/api/v1/deals/${dealId}/quotations`).send({}),
      ];
      for (const [index, attempt] of attempts.entries()) {
        const res = await attempt.set(tanvir.auth);
        expect([index, res.status, res.body.code]).toEqual([index, 404, 'NOT_FOUND']);
      }
      expect((await t.http.get(`/api/v1/deals/${dealId}`).set(nusrat.auth)).status).toBe(200);
      expect((await t.http.post(`/api/v1/quotations/${id}/accept`).set(nusrat.auth)).status).toBe(403);
    });

    it("lists only the salesperson's own deals", async () => {
      const mine = await createDeal(t, tanvir, { title: 'Only mine' });
      await createDeal(t, rina, { title: 'Only Rina' });
      const res = await t.http.get('/api/v1/deals?per_page=100').set(tanvir.auth);
      const owners = new Set(res.body.data.map((d: { salesperson: { id: string } }) => d.salesperson.id));
      expect([...owners]).toEqual([tanvir.id]);
      expect(res.body.data.map((d: { id: string }) => d.id)).toContain(mine.id);
    });

    it('answers 401 without a valid token', async () => {
      const none = await t.http.get('/api/v1/deals');
      const bad = await t.http.get('/api/v1/deals').set('Authorization', 'Bearer not-a-token');
      const old = t.get(JwtService).sign(toClaims(tanvir.caller), { expiresIn: -60 });
      const expired = await t.http.get('/api/v1/deals').set('Authorization', `Bearer ${old}`);
      expect([none.status, bad.status, expired.status]).toEqual([401, 401, 401]);
      expect(none.body.code).toBe('UNAUTHENTICATED');
    });
  });

  describe('Story E2: director approval above ৳ 1,00,000', () => {
    it('sends a quotation of exactly ৳ 1,00,000 without approval', async () => {
      const { id } = await sentQuotation(t, tanvir, [{ product_id: sofaId, quantity: 2 }]);
      const res = await api(t, tanvir).get(`/api/v1/quotations/${id}`);
      expect(res.body).toMatchObject({ total: '100000.00', needs_approval: false, status: 'sent' });
    });

    it('refuses to send a quotation above ৳ 1,00,000 without approval', async () => {
      const deal = await createDeal(t, tanvir);
      const draft = await api(t, tanvir).quote(deal.id, [{ product_id: tableId, quantity: 1 }]);
      const res = await api(t, tanvir).act(draft.body.id, 'send');
      expect(res.status).toBe(409);
      expect(res.body.code).toBe('APPROVAL_REQUIRED');
      expect((await api(t, tanvir).get(`/api/v1/quotations/${draft.body.id}`)).body.status).toBe('draft');
    });

    it("submits a large quotation to the director's queue", async () => {
      const id = await pending();
      expect((await api(t, tanvir).get(`/api/v1/quotations/${id}`)).body.status).toBe('pending_approval');
      const queue = await t.http.get('/api/v1/approvals?per_page=100').set(nusrat.auth);
      expect(queue.status).toBe(200);
      expect(queue.body.data.find((item: { quotation_id: string }) => item.quotation_id === id)).toMatchObject({
        total: '120000.00',
        currency: 'BDT',
      });
    });

    it('director approves, then the salesperson sends', async () => {
      const id = await pending();
      const approved = await api(t, nusrat).act(id, 'approve');
      expect(approved.body).toMatchObject({ status: 'approved', approved_by: nusrat.id });
      const sent = await api(t, tanvir).act(id, 'send');
      expect(sent.status).toBe(200);
      expect(sent.body.status).toBe('sent');
    });

    it('director returns a quotation to draft with a note', async () => {
      const id = await pending();
      const short = await api(t, nusrat).act(id, 'return', { note: 'no' });
      expect(short.status).toBe(422);
      const res = await api(t, nusrat).act(id, 'return', { note: 'Check the table price' });
      expect(res.body).toMatchObject({ status: 'draft', return_note: 'Check the table price' });
      expect((await api(t, nusrat).act(id, 'approve')).body.code).toBe('INVALID_TRANSITION');
    });

    it('a salesperson cannot approve, 403', async () => {
      const id = await pending();
      const res = await api(t, tanvir).act(id, 'approve');
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('FORBIDDEN');
      expect((await t.http.get('/api/v1/approvals').set(tanvir.auth)).status).toBe(403);
    });
  });
});
