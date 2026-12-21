import { eq } from 'drizzle-orm';
import { customers } from '../../src/database/schema';
import { api, createCustomer, createDeal, createProduct, createUser, StaffUser } from '../support/builders';
import { createTestApp, TestApp } from '../support/test-app';

describe('Epics A and B: deals, quotations and prices', () => {
  let t: TestApp;
  let tanvir: StaffUser;
  let nusrat: StaffUser;

  beforeAll(async () => {
    t = await createTestApp();
    tanvir = await createUser(t, 'salesperson', 'Tanvir Ahmed');
    nusrat = await createUser(t, 'sales_director', 'Nusrat Jahan');
  });
  afterAll(() => t.close());

  describe('Story A1: record a customer', () => {
    it('creates a customer with a name and a phone', async () => {
      const res = await t.http
        .post('/api/v1/customers')
        .set(tanvir.auth)
        .send({ name: 'Mr Hasan', phone: '01711000000' });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ name: 'Mr Hasan', phone: '01711000000' });
      const listed = await t.http.get('/api/v1/customers?q=Hasan').set(nusrat.auth);
      expect(listed.body.data.map((c: { id: string }) => c.id)).toContain(res.body.id);
    });

    it('rejects a customer without a name with 422 naming name', async () => {
      const res = await t.http.post('/api/v1/customers').set(tanvir.auth).send({ phone: '01711000000' });
      expect(res.status).toBe(422);
      expect(res.body.errors).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'name' })]));
    });

    it('saves a Bangla customer name unchanged', async () => {
      const name = 'মোঃ হাসান';
      const res = await t.http
        .post('/api/v1/customers')
        .set(tanvir.auth)
        .send({ name: 'Hasan', name_bn: name.normalize('NFD'), phone: '01711000001' });
      expect(res.status).toBe(201);
      expect(res.body.name_bn).toBe(name.normalize('NFC'));
      const [row] = await t.db.select().from(customers).where(eq(customers.id, res.body.id));
      expect(row.nameBn).toBe(name.normalize('NFC'));
      const updated = await t.http
        .patch(`/api/v1/customers/${res.body.id}`)
        .set(tanvir.auth)
        .send({ email: 'hasan@example.com' });
      expect(updated.body).toMatchObject({ name_bn: name, email: 'hasan@example.com' });
      expect((await t.http.get(`/api/v1/customers/${res.body.id}`).set(tanvir.auth)).body.name_bn).toBe(name);
    });
  });

  describe('Story A2: open a deal', () => {
    it('creates a deal with customer, salesperson and expected amount', async () => {
      const customer = await createCustomer(t, tanvir.id);
      const res = await t.http
        .post('/api/v1/deals')
        .set(tanvir.auth)
        .send({ customer_id: customer.id, title: 'Sofa set', expected_amount: '80000.00' });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        title: 'Sofa set',
        stage: 'new',
        expected_amount: '80000.00',
        currency: 'BDT',
        salesperson: { id: tanvir.id, full_name: 'Tanvir Ahmed' },
      });
    });

    it('rejects a deal without a customer with 422 naming customer_id', async () => {
      const res = await t.http
        .post('/api/v1/deals')
        .set(tanvir.auth)
        .send({ title: 'Sofa set', expected_amount: '80000.00' });
      expect(res.status).toBe(422);
      expect(res.body.errors).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'customer_id' })]));
    });

    it('rejects a deal with a zero expected amount', async () => {
      const customer = await createCustomer(t, tanvir.id);
      for (const amount of ['0.00', '-5.00']) {
        const res = await t.http
          .post('/api/v1/deals')
          .set(tanvir.auth)
          .send({ customer_id: customer.id, title: 'Sofa', expected_amount: amount });
        expect(res.status).toBe(422);
        expect(res.body.errors).toEqual(
          expect.arrayContaining([expect.objectContaining({ field: 'expected_amount' })]),
        );
      }
      const unknown = await t.http
        .post('/api/v1/deals')
        .set(tanvir.auth)
        .send({ customer_id: tanvir.id, title: 'Sofa', expected_amount: '10.00' });
      expect(unknown.status).toBe(422);
    });
  });

  describe('Story A3: build a quotation from the price list', () => {
    it('totals a quotation from price list lines', async () => {
      const sofa = await createProduct(t, 60_000, 'Three-seat sofa');
      const cushion = await createProduct(t, 1_500, 'Cushion');
      const deal = await createDeal(t, tanvir);
      const res = await api(t, tanvir).quote(deal.id, [
        { product_id: sofa.id, quantity: 1 },
        { product_id: cushion.id, quantity: 2 },
      ]);
      expect(res.status).toBe(201);
      expect(res.body.lines.map((l: { line_total: string }) => l.line_total)).toEqual(['60000.00', '3000.00']);
      expect(res.body.total).toBe('63000.00');
    });

    it('ignores a total sent by the client', async () => {
      const sofa = await createProduct(t, 60_000);
      const cushion = await createProduct(t, 1_500);
      const deal = await createDeal(t, tanvir);
      const res = await t.http
        .post(`/api/v1/deals/${deal.id}/quotations`)
        .set(tanvir.auth)
        .send({
          total: '1.00',
          lines: [
            { product_id: sofa.id, quantity: 1, unit_price: '1.00' },
            { product_id: cushion.id, quantity: 2 },
          ],
        });
      expect(res.status).toBe(201);
      expect(res.body.total).toBe('63000.00');
    });

    it('creates the first quotation as version 1 draft', async () => {
      const deal = await createDeal(t, tanvir);
      const res = await t.http.post(`/api/v1/deals/${deal.id}/quotations`).set(tanvir.auth).send({});
      expect(res.body).toMatchObject({ version: 1, status: 'draft', total: '0.00', lines: [] });
    });
  });

  describe('Story B1: refuse bad quantities and products', () => {
    it('rejects quantity 0 with 422 naming the line', async () => {
      const sofa = await createProduct(t, 60_000);
      const deal = await createDeal(t, tanvir);
      const res = await api(t, tanvir).quote(deal.id, [{ product_id: sofa.id, quantity: 0 }]);
      expect(res.status).toBe(422);
      expect(res.body.errors).toEqual([expect.objectContaining({ field: 'lines[0].quantity' })]);
    });

    it('rejects a non-integer or negative quantity', async () => {
      const sofa = await createProduct(t, 60_000);
      const deal = await createDeal(t, tanvir);
      for (const quantity of [1.5, -1]) {
        const res = await api(t, tanvir).quote(deal.id, [
          { product_id: sofa.id, quantity: 1 },
          { product_id: sofa.id, quantity },
        ]);
        expect(res.status).toBe(422);
        expect(res.body.errors[0].field).toBe('lines[1].quantity');
      }
    });

    it('rejects an inactive product', async () => {
      const old = await createProduct(t, 4_000, 'Old bench', false);
      const deal = await createDeal(t, tanvir);
      const res = await api(t, tanvir).quote(deal.id, [{ product_id: old.id, quantity: 1 }]);
      expect(res.status).toBe(422);
      expect(res.body.errors).toEqual([
        expect.objectContaining({ field: 'lines[0].product_id', code: 'PRODUCT_INACTIVE' }),
      ]);
      const missing = await api(t, tanvir).quote(deal.id, [{ product_id: deal.id, quantity: 1 }]);
      expect(missing.body.errors[0].code).toBe('PRODUCT_NOT_FOUND');
    });
  });

  describe('Story B2: keep quoted prices', () => {
    it('keeps the quoted price after the price list changes', async () => {
      const sofa = await createProduct(t, 60_000);
      const cushion = await createProduct(t, 1_500);
      const deal = await createDeal(t, tanvir);
      const quoted = await api(t, tanvir).quote(deal.id, [
        { product_id: sofa.id, quantity: 1 },
        { product_id: cushion.id, quantity: 2 },
      ]);
      const raised = await t.http
        .patch(`/api/v1/products/${sofa.id}`)
        .set(nusrat.auth)
        .send({ unit_price: '65000.00' });
      expect(raised.body.unit_price).toBe('65000.00');
      const again = await api(t, tanvir).get(`/api/v1/quotations/${quoted.body.id}`);
      expect(again.body.lines[0].unit_price).toBe('60000.00');
      expect(again.body.total).toBe('63000.00');
    });

    it("uses today's price for a product added to a draft", async () => {
      const sofa = await createProduct(t, 60_000);
      const deal = await createDeal(t, tanvir);
      const draft = await api(t, tanvir).quote(deal.id, []);
      await t.http.patch(`/api/v1/products/${sofa.id}`).set(nusrat.auth).send({ unit_price: '65000.00' });
      const res = await t.http
        .put(`/api/v1/quotations/${draft.body.id}/lines`)
        .set(tanvir.auth)
        .send({ lines: [{ product_id: sofa.id, quantity: 1 }] });
      expect(res.status).toBe(200);
      expect(res.body.lines[0]).toMatchObject({ unit_price: '65000.00', line_total: '65000.00' });
      expect(res.body.total).toBe('65000.00');
    });
  });
});
