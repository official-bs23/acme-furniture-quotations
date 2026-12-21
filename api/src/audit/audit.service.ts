import { Inject, Injectable } from '@nestjs/common';
import { count, desc, eq } from 'drizzle-orm';
import { Clock } from '../common/clock';
import { Page, PageQueryDto, pageWindow, toPage } from '../common/pagination';
import { DATABASE, Database, Executor } from '../database/database';
import { AuditEntityType, auditEvents, users } from '../database/schema';

export interface AuditEntry {
  entityType: AuditEntityType;
  entityId: string;
  dealId?: string | null;
  action: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  /** Null when the system made the change (for example the daily expiry sweep). */
  actorId: string | null;
}

export interface HistoryItem {
  id: string;
  entity_type: AuditEntityType;
  entity_id: string;
  action: string;
  before: unknown;
  after: unknown;
  actor: { id: string; full_name: string } | null;
  occurred_at: Date;
}

/** Writes the change history inside the caller's transaction, so a change and its record succeed or fail together. */
@Injectable()
export class AuditService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly clock: Clock,
  ) {}

  async record(executor: Executor, entries: AuditEntry[]): Promise<void> {
    if (entries.length === 0) return;
    const occurredAt = this.clock.now();
    await executor.insert(auditEvents).values(
      entries.map((entry) => ({
        entityType: entry.entityType,
        entityId: entry.entityId,
        dealId: entry.dealId ?? null,
        action: entry.action,
        before: entry.before ?? null,
        after: entry.after ?? null,
        actorId: entry.actorId,
        occurredAt,
      })),
    );
  }

  async listForDeal(dealId: string, query: PageQueryDto): Promise<Page<HistoryItem>> {
    const where = eq(auditEvents.dealId, dealId);
    const rows = await this.db
      .select({ event: auditEvents, actorName: users.fullName })
      .from(auditEvents)
      .leftJoin(users, eq(users.id, auditEvents.actorId))
      .where(where)
      .orderBy(desc(auditEvents.occurredAt), desc(auditEvents.id))
      .limit(pageWindow(query).limit)
      .offset(pageWindow(query).offset);
    const [{ total }] = await this.db.select({ total: count() }).from(auditEvents).where(where);
    return toPage(
      rows.map(({ event, actorName }) => ({
        id: event.id,
        entity_type: event.entityType,
        entity_id: event.entityId,
        action: event.action,
        before: event.before,
        after: event.after,
        actor: event.actorId ? { id: event.actorId, full_name: actorName ?? '' } : null,
        occurred_at: event.occurredAt,
      })),
      total,
      query,
    );
  }
}
