import {
  api,
  createCustomer,
  createDeal,
  createProduct,
  createUser,
  sentQuotation,
  StaffUser,
} from '../support/builders';
import { createTestApp, TestApp } from '../support/test-app';

describe('Epics C and D: sending, versions and finding deals', () => {
  let t: TestApp;
  let tanvir: StaffUser;
  let nusrat: StaffUser;
  let sofaId: string;
  let tableId: string;

  beforeAll(async () => {
    t = await createTestApp();
    tanvir = await createUser(t, 'salesperson');
    nusrat = await createUser(t, 'sales_director');
    sofaId = (await createProduct(t, 60_000)).id;
    tableId = (await createProduct(t, 120_000)).id;
  });
  afterAll(() => t.close());

  const sofa = (quantity = 1) => [{ product_id: sofaId, quantity }];
  const putLines = (id: string) =>
    t.http
      .put(`/api/v1/quotations/${id}/lines`)
      .set(tanvir.auth)
      .send({ lines: sofa(2) });

  describe('Story C1: send a quotation', () => {
    it('sends a draft quotation and moves the deal to proposal', async () => {
      const deal = await createDeal(t, tanvir);
      const draft = await api(t, tanvir).quote(deal.id, sofa());
      const sent = await api(t, tanvir).act(draft.body.id, 'send');
      expect(sent.status).toBe(200);
      expect(sent.body).toMatchObject({ status: 'sent', sent_at: '2026-12-01T05:00:00.000Z' });
      expect((await api(t, tanvir).get(`/api/v1/deals/${deal.id}`)).body.stage).toBe('proposal');
    });

    it('refuses an invalid transition such as draft to accepted', async () => {
      const deal = await createDeal(t, tanvir);
      const draft = await api(t, tanvir).quote(deal.id, sofa());
      const res = await api(t, tanvir).act(draft.body.id, 'accept');
      expect(res.status).toBe(409);
      expect(res.body.code).toBe('INVALID_TRANSITION');
      const empty = await api(t, tanvir).quote(deal.id, []);
      expect((await api(t, tanvir).act(empty.body.id, 'send')).body.code).toBe('EMPTY_QUOTATION');
      expect((await api(t, tanvir).act(draft.body.id, 'submit')).status).toBe(409);
    });
  });

  describe('Story C2: lock what the customer has seen', () => {
    it('refuses to edit a sent quotation with 409', async () => {
      const { id } = await sentQuotation(t, tanvir, sofa());
      const res = await putLines(id);
      expect(res.status).toBe(409);
      expect(res.body.code).toBe('QUOTATION_LOCKED');
      expect((await api(t, tanvir).get(`/api/v1/quotations/${id}`)).body.total).toBe('60000.00');
    });

    it('refuses to edit a quotation waiting for or holding approval', async () => {
      const deal = await createDeal(t, tanvir);
      const big = await api(t, tanvir).quote(deal.id, [{ product_id: tableId, quantity: 1 }]);
      await api(t, tanvir).act(big.body.id, 'submit');
      expect((await putLines(big.body.id)).body.code).toBe('QUOTATION_LOCKED');
      await api(t, nusrat).act(big.body.id, 'approve');
      expect((await putLines(big.body.id)).body.code).toBe('QUOTATION_LOCKED');
    });
  });

  describe('Story C3: make a new version', () => {
    it('creates version 2 from a sent quotation as a draft copy', async () => {
      const { id, dealId } = await sentQuotation(t, tanvir, sofa(1));
      await t.http.patch(`/api/v1/products/${sofaId}`).set(nusrat.auth).send({ unit_price: '61000.00' });
      const v2 = await api(t, tanvir).act(id, 'revise');
      await t.http.patch(`/api/v1/products/${sofaId}`).set(nusrat.auth).send({ unit_price: '60000.00' });
      expect(v2.status).toBe(201);
      expect(v2.body).toMatchObject({
        deal_id: dealId,
        version: 2,
        status: 'draft',
        revised_from_id: id,
        total: '60000.00',
      });
      expect(v2.body.lines[0]).toMatchObject({ unit_price: '60000.00', quantity: 1 });
    });

    it('numbers a new version one above the highest version', async () => {
      const { id } = await sentQuotation(t, tanvir, sofa());
      await api(t, tanvir).act(id, 'revise');
      const v3 = await api(t, tanvir).act(id, 'revise');
      expect(v3.body.version).toBe(3);
    });

    it('refuses a new version on a closed deal', async () => {
      const { id, dealId } = await sentQuotation(t, tanvir, sofa());
      await t.http.post(`/api/v1/deals/${dealId}/lose`).set(tanvir.auth).send({ reason: 'Bought elsewhere' });
      const res = await api(t, tanvir).act(id, 'revise');
      expect(res.status).toBe(409);
      expect(res.body.code).toBe('DEAL_CLOSED');
      expect((await api(t, tanvir).quote(dealId, sofa())).body.code).toBe('DEAL_CLOSED');
    });
  });

  describe('Story C4: record a rejection', () => {
    it('records a rejection with a reason', async () => {
      const { id } = await sentQuotation(t, tanvir, sofa());
      const res = await api(t, tanvir).act(id, 'reject', { reason: 'Too costly' });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ status: 'rejected', rejection_reason: 'Too costly' });
    });
  });

  describe('Story D1: find deals', () => {
    let rina: StaffUser;
    let hasanId: string;

    beforeAll(async () => {
      rina = await createUser(t, 'salesperson');
      hasanId = (await createCustomer(t, rina.id, 'Mr Hasan', 'মোঃ হাসান')).id;
      const other = await createCustomer(t, rina.id, 'Shirin Sultana');
      await createDeal(t, rina, { customerId: hasanId, title: 'Sofa for Hasan' });
      const proposal = await createDeal(t, rina, { customerId: other.id, title: 'Dining set' });
      await sentQuotation(t, rina, sofa(), proposal.id);
      for (let n = 0; n < 23; n += 1) await createDeal(t, rina, { customerId: other.id });
    });

    const list = (query: string) => t.http.get(`/api/v1/deals?${query}`).set(rina.auth);

    it('filters deals by stage', async () => {
      const res = await list('stage=proposal');
      expect(res.body.data.map((d: { title: string }) => d.title)).toEqual(['Dining set']);
    });

    it('filters deals by customer', async () => {
      const res = await list(`customer_id=${hasanId}`);
      expect(res.body.data.map((d: { title: string }) => d.title)).toEqual(['Sofa for Hasan']);
    });

    it('finds a deal by a Bangla customer name', async () => {
      const res = await list(`q=${encodeURIComponent('হাসান')}`);
      expect(res.body.data.map((d: { title: string }) => d.title)).toEqual(['Sofa for Hasan']);
    });

    it('pages the deal list', async () => {
      const res = await list('page=2&per_page=20&sort=title');
      expect(res.body.data).toHaveLength(5);
      expect(res.body.meta).toEqual({ page: 2, per_page: 20, total: 25, total_pages: 2 });
      expect((await list('sort=colour')).status).toBe(422);
      const director = await t.http.get(`/api/v1/deals?salesperson_id=${rina.id}&per_page=1`).set(nusrat.auth);
      expect(director.body.meta.total).toBe(25);
    });
  });

  describe('Story D2: see every version of a deal', () => {
    it('lists version 1 rejected and version 2 sent', async () => {
      const { id, dealId } = await sentQuotation(t, tanvir, sofa());
      await api(t, tanvir).act(id, 'reject');
      const v2 = await api(t, tanvir).act(id, 'revise');
      await api(t, tanvir).act(v2.body.id, 'send');
      const res = await api(t, tanvir).get(`/api/v1/deals/${dealId}/quotations`);
      expect(res.body.map((q: { version: number; status: string }) => [q.version, q.status])).toEqual([
        [2, 'sent'],
        [1, 'rejected'],
      ]);
      expect(res.body[0]).toMatchObject({ total: '60000.00', valid_until: '2026-12-16' });
    });
  });
});
