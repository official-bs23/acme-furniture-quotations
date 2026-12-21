import { addDays, dhakaMonthRange, isIsoMonth, toDhakaDate } from '../../src/common/dates';
import { fromPoisha, toPoisha } from '../../src/common/money';
import { loadConfig } from '../../src/config/config';
import { resolveMonth } from '../../src/reports/report.rules';

describe('dates in Dhaka', () => {
  it('turns instants into Dhaka calendar dates', () => {
    expect(toDhakaDate(new Date('2026-11-30T18:00:00.000Z'))).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('gives Dhaka month boundaries', () => {
    expect(dhakaMonthRange('2026-12')).toEqual({
      start: new Date('2026-11-30T18:00:00.000Z'),
      end: new Date('2026-12-31T18:00:00.000Z'),
    });
    expect([isIsoMonth('2026-12'), isIsoMonth('2026-13'), isIsoMonth(12)]).toEqual([true, false, false]);
    expect([
      resolveMonth(undefined, '2026-12-21'),
      resolveMonth('2026-11', '2026-12-21'),
      resolveMonth('bad', '2026-12-21'),
    ]).toEqual(['2026-12', '2026-11', null]);
  });
});

describe('money', () => {
  it('converts between decimal text and poisha exactly', () => {
    expect([toPoisha('63000.5'), toPoisha('0.01'), toPoisha('1e5'), toPoisha('-1.00')]).toEqual([
      6_300_050,
      1,
      null,
      null,
    ]);
    expect([fromPoisha(6_300_050), fromPoisha(5)]).toEqual(['63000.50', '0.05']);
  });
});

describe('config', () => {
  const base = { DATABASE_URL: 'pglite', JWT_SECRET: 'a-test-secret-of-length' };

  it('reads settings with defaults', () => {
    expect(loadConfig({ ...base, CORS_ORIGINS: 'http://a.test, http://b.test', JOBS_ENABLED: 'false' })).toMatchObject({
      port: 3000,
      corsOrigins: ['http://a.test', 'http://b.test'],
      jobsEnabled: false,
      accessTokenTtlSeconds: 900,
    });
  });

  it('refuses a bad config', () => {
    expect(() => loadConfig({ DATABASE_URL: 'pglite' })).toThrow('JWT_SECRET');
    expect(() => loadConfig({ ...base, JWT_SECRET: 'short' })).toThrow('16');
    expect(() => loadConfig({ ...base, PORT: 'abc' })).toThrow('PORT');
  });
});
