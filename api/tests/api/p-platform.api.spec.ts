import { eq } from 'drizzle-orm';
import { refreshTokens, users } from '../../src/database/schema';
import { createProduct, createUser, StaffUser, TEST_PASSWORD } from '../support/builders';
import { createTestApp, TestApp } from '../support/test-app';

describe('Epic P: platform', () => {
  let t: TestApp;
  let tanvir: StaffUser;
  let nusrat: StaffUser;

  beforeAll(async () => {
    t = await createTestApp();
    tanvir = await createUser(t, 'salesperson', 'Tanvir Ahmed');
    nusrat = await createUser(t, 'sales_director', 'Nusrat Jahan');
  });
  afterAll(() => t.close());

  const login = (email: string, password: string) => t.http.post('/api/v1/auth/login').send({ email, password });

  describe('Story P1: sign in', () => {
    it('signs in with the right password', async () => {
      const res = await login(tanvir.email.toUpperCase(), TEST_PASSWORD);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ token_type: 'Bearer', expires_in: 900 });
      expect(typeof res.body.refresh_token).toBe('string');
      const me = await t.http.get('/api/v1/auth/me').set('Authorization', `Bearer ${res.body.access_token}`);
      expect(me.body).toMatchObject({ id: tanvir.id, full_name: 'Tanvir Ahmed', role: 'salesperson' });
      const [user] = await t.db.select().from(users).where(eq(users.id, tanvir.id));
      expect(user.passwordHash.startsWith('$argon2id$')).toBe(true);
    });

    it('refuses a wrong password with 401', async () => {
      const wrong = await login(tanvir.email, 'not-the-password');
      const unknown = await login('nobody@example.test', 'not-the-password');
      expect([wrong.status, unknown.status]).toEqual([401, 401]);
      expect(wrong.body.code).toBe('INVALID_CREDENTIALS');
      expect(unknown.body.message).toBe(wrong.body.message);
      expect(wrong.body).not.toHaveProperty('access_token');
    });

    it('refuses a reused refresh token', async () => {
      const first = await login(nusrat.email, TEST_PASSWORD);
      const rotated = await t.http.post('/api/v1/auth/refresh').send({ refresh_token: first.body.refresh_token });
      expect(rotated.status).toBe(200);
      expect(rotated.body.refresh_token).not.toBe(first.body.refresh_token);
      const reused = await t.http.post('/api/v1/auth/refresh').send({ refresh_token: first.body.refresh_token });
      expect(reused.status).toBe(401);
      const afterReuse = await t.http.post('/api/v1/auth/refresh').send({ refresh_token: rotated.body.refresh_token });
      expect(afterReuse.status).toBe(401);
      const session = await login(nusrat.email, TEST_PASSWORD);
      const out = await t.http
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${session.body.access_token}`)
        .send({ refresh_token: session.body.refresh_token });
      expect(out.status).toBe(204);
      const [row] = await t.db
        .select()
        .from(refreshTokens)
        .where(eq(refreshTokens.userId, nusrat.id))
        .orderBy(refreshTokens.createdAt)
        .limit(1);
      expect(row.revokedAt).not.toBeNull();
      t.clock.set('2026-12-20T05:00:00.000Z');
      const stale = await login(nusrat.email, TEST_PASSWORD);
      t.clock.set('2026-12-30T05:00:00.000Z');
      expect((await t.http.post('/api/v1/auth/refresh').send({ refresh_token: stale.body.refresh_token })).status).toBe(
        401,
      );
      t.clock.set('2026-12-01T05:00:00.000Z');
    });

    it('limits repeated sign-in attempts', async () => {
      const email = 'someone@example.test';
      const results = [];
      for (let n = 0; n < 6; n += 1) results.push((await login(email, 'wrong-password')).status);
      expect(results.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
      expect(results[5]).toBe(429);
    });
  });

  describe('Story P2: price list', () => {
    it('director adds a product to the price list', async () => {
      const res = await t.http
        .post('/api/v1/products')
        .set(nusrat.auth)
        .send({ sku: 'SOF-001', name: 'Three-seat sofa', name_bn: 'তিন আসনের সোফা', unit_price: '60000.00' });
      expect(res.status).toBe(201);
      const list = await t.http.get('/api/v1/products?q=sofa&active=true').set(tanvir.auth);
      expect(list.body.data).toEqual([
        expect.objectContaining({ sku: 'SOF-001', unit_price: '60000.00', currency: 'BDT' }),
      ]);
      const again = await t.http
        .post('/api/v1/products')
        .set(nusrat.auth)
        .send({ sku: 'SOF-001', name: 'Copy', unit_price: '1.00' });
      expect([again.status, again.body.code]).toEqual([409, 'DUPLICATE']);
    });

    it('a salesperson cannot change prices, 403', async () => {
      const product = await createProduct(t, 1_500);
      const change = await t.http.patch(`/api/v1/products/${product.id}`).set(tanvir.auth).send({ unit_price: '1.00' });
      const add = await t.http
        .post('/api/v1/products')
        .set(tanvir.auth)
        .send({ sku: 'X-1', name: 'X', unit_price: '1.00' });
      expect([change.status, add.status]).toEqual([403, 403]);
      const off = await t.http.patch(`/api/v1/products/${product.id}`).set(nusrat.auth).send({ is_active: false });
      expect(off.body.is_active).toBe(false);
      const missing = await t.http.patch(`/api/v1/products/${tanvir.id}`).set(nusrat.auth).send({ is_active: false });
      expect(missing.status).toBe(404);
    });

    it('rejects a zero price', async () => {
      const res = await t.http
        .post('/api/v1/products')
        .set(nusrat.auth)
        .send({ sku: 'TBL-009', name: 'Table', unit_price: '0.00' });
      expect(res.status).toBe(422);
      expect(res.body.errors).toEqual([expect.objectContaining({ field: 'unit_price' })]);
    });
  });

  describe('Story P3: safe errors and logs', () => {
    it('answers errors as problem+json without a stack trace', async () => {
      const cases = [
        await t.http.get('/api/v1/deals/not-a-uuid').set(tanvir.auth),
        await t.http
          .post('/api/v1/customers')
          .set(tanvir.auth)
          .set('Content-Type', 'application/json')
          .send('{"name":'),
        await t.http.get('/api/v1/no-such-route').set(tanvir.auth),
      ];
      for (const res of cases) {
        expect(res.headers['content-type']).toContain('application/problem+json');
        expect(res.body).toEqual(
          expect.objectContaining({
            type: expect.any(String),
            status: res.status,
            code: expect.any(String),
            request_id: expect.any(String),
          }),
        );
        expect(JSON.stringify(res.body)).not.toMatch(/at .*\.ts|stack/i);
      }
      expect(cases.map((res) => res.status)).toEqual([404, 400, 404]);
      const health = await t.http.get('/api/v1/health');
      expect(health.body).toEqual({ status: 'ok', database: 'up' });
    });

    it('never logs passwords or tokens', async () => {
      t.logLines.length = 0;
      const res = await login(tanvir.email, TEST_PASSWORD);
      await t.http.get('/api/v1/auth/me').set('Authorization', `Bearer ${res.body.access_token}`);
      const logs = t.logLines.join('\n');
      expect(logs).toContain('/api/v1/auth/login');
      expect(logs).not.toContain(TEST_PASSWORD);
      expect(logs).not.toContain(res.body.access_token);
      expect(logs).not.toContain(res.body.refresh_token);
    });
  });
});
