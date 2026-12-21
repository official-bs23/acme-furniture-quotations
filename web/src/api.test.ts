import { api, ApiError, tokenStore } from './api';
import { fakeApi } from './test/fakeApi';
import { formatDate, formatTaka, formatTime } from './format';

describe('api client', () => {
  it('refreshes the token once on 401 and retries', async () => {
    tokenStore.set({ access_token: 'old', refresh_token: 'r1' });
    let first = true;
    const calls = fakeApi({
      'GET /api/v1/deals': () => (first ? ((first = false), [401, { code: 'UNAUTHENTICATED' }]) : { ok: true }),
      'POST /api/v1/auth/refresh': { access_token: 'new', refresh_token: 'r2' },
    });
    expect(await api.get('/api/v1/deals')).toEqual({ ok: true });
    expect(tokenStore.get()).toEqual({ access_token: 'new', refresh_token: 'r2' });
    expect(calls.map((c) => c.url)).toEqual(['/api/v1/deals', '/api/v1/auth/refresh', '/api/v1/deals']);
  });

  it('signs out when the refresh token is refused', async () => {
    tokenStore.set({ access_token: 'old', refresh_token: 'r1' });
    fakeApi({
      'GET /api/v1/deals': [401, { code: 'UNAUTHENTICATED', message: 'Sign in' }],
      'POST /api/v1/auth/refresh': [401, {}],
    });
    await expect(api.get('/api/v1/deals')).rejects.toMatchObject({ status: 401, code: 'UNAUTHENTICATED' });
    expect(tokenStore.get()).toBeNull();
  });

  it('turns problem+json into an error with fields', async () => {
    fakeApi({
      'POST /api/v1/deals': [
        422,
        { code: 'VALIDATION_FAILED', message: 'Fix', errors: [{ field: 'title', message: 'Required' }] },
      ],
      'PUT /api/v1/x': [500, 'not json'],
      'PATCH /api/v1/y': [204, null],
    });
    const error = (await api.post('/api/v1/deals', {}).catch((e: unknown) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.fields).toEqual([{ field: 'title', message: 'Required' }]);
    await expect(api.put('/api/v1/x', {})).rejects.toMatchObject({ status: 500 });
    expect(await api.patch('/api/v1/y', {})).toBeUndefined();
  });
});

describe('formatting', () => {
  it('shows taka with lakh grouping and Dhaka dates', () => {
    expect(formatTaka('120000.00')).toBe('৳ 1,20,000.00');
    expect(formatTaka(null)).toBe('');
    expect(formatDate('2026-12-16')).toBe('16 Dec 2026');
    expect(formatDate(null)).toBe('');
    expect(formatTime('2026-11-30T18:30:00.000Z')).toContain('1 Dec');
  });
});
