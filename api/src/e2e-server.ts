import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { FixedClock } from './common/clock';
import { toDhakaDate } from './common/dates';
import { createLogger, PinoNestLogger } from './common/logging';
import { AppConfig } from './config/config';
import { DATABASE, Database } from './database/database';
import { seed } from './database/seed';

/**
 * The API for browser tests: in-memory PostgreSQL (PGlite) with the real migrations, demo data and a fixed
 * clock, so the browser tests need no database server and give the same dates every run.
 */
async function bootstrap(): Promise<void> {
  const now = process.env.E2E_NOW ?? '2026-12-15T04:00:00.000Z';
  const config: AppConfig = {
    port: Number(process.env.PORT ?? 3100),
    corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:4173').split(','),
    databaseUrl: 'pglite',
    jwtSecret: 'browser-tests-only-not-a-real-secret',
    accessTokenTtlSeconds: 900,
    refreshTokenTtlDays: 7,
    jobsEnabled: false,
    logLevel: 'warn',
  };
  const clock = new FixedClock(now);
  const logger = createLogger(config.logLevel);
  const app = await NestFactory.create(AppModule.register(config, clock), {
    logger: new PinoNestLogger(logger),
    bodyParser: false,
  });
  configureApp(app, config, logger);
  await seed(
    app.get<Database>(DATABASE),
    process.env.E2E_PASSWORD ?? 'demo-password-1',
    toDhakaDate(clock.now()),
    clock.now(),
  );
  await app.listen(config.port);
  logger.warn({ port: config.port, now }, 'Browser-test API listening');
}

void bootstrap();
