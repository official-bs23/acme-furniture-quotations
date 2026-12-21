import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import TestAgent from 'supertest/lib/agent';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { toClaims } from '../../src/auth/tokens';
import { CallerContext } from '../../src/common/caller-context';
import { FixedClock } from '../../src/common/clock';
import { createLogger } from '../../src/common/logging';
import { AppConfig } from '../../src/config/config';
import { DATABASE, Database } from '../../src/database/database';

/** Tuesday 1 December 2026, 11:00 in Dhaka. */
export const DEFAULT_NOW = '2026-12-01T05:00:00.000Z';

export const TEST_CONFIG: AppConfig = {
  port: 0,
  corsOrigins: ['http://localhost:5173'],
  databaseUrl: 'pglite',
  jwtSecret: 'test-only-secret-not-used-anywhere-else',
  accessTokenTtlSeconds: 900,
  refreshTokenTtlDays: 7,
  jobsEnabled: false,
  logLevel: 'info',
};

export interface TestApp {
  app: INestApplication;
  http: TestAgent;
  db: Database;
  clock: FixedClock;
  logLines: string[];
  tokenFor(caller: CallerContext): string;
  get<T>(type: abstract new (...args: never[]) => T): T;
  close(): Promise<void>;
}

/** A full app on an in-memory PostgreSQL (PGlite) with the real migrations and a fixed clock. */
export async function createTestApp(now: string = DEFAULT_NOW): Promise<TestApp> {
  const clock = new FixedClock(now);
  const moduleRef = await Test.createTestingModule({ imports: [AppModule.register(TEST_CONFIG, clock)] }).compile();
  const app = moduleRef.createNestApplication({ bodyParser: false, logger: false });
  const logLines: string[] = [];
  configureApp(app, TEST_CONFIG, createLogger('info', { write: (line: string) => logLines.push(line) }));
  await app.init();
  const jwt = app.get(JwtService);
  return {
    app,
    http: request(app.getHttpServer()),
    db: app.get<Database>(DATABASE),
    clock,
    logLines,
    tokenFor: (caller) => jwt.sign(toClaims(caller), { expiresIn: 900 }),
    get: (type) => app.get(type),
    close: () => app.close(),
  };
}
