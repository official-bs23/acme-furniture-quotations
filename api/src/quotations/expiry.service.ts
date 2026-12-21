import { Inject, Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { and, eq, lt, SQL } from 'drizzle-orm';
import { AuditService } from '../audit/audit.service';
import { Clock } from '../common/clock';
import { BUSINESS_TIME_ZONE } from '../common/dates';
import { DATABASE, Database } from '../database/database';
import { quotations } from '../database/schema';

/**
 * A sent quotation past its last valid day becomes Expired. This happens before any read of or action on it
 * (so the status is never stale) and in a daily sweep at 00:05 Dhaka time. The history records actor "system".
 */
@Injectable()
export class ExpiryService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  async expireOverdue(scope?: { dealId?: string; quotationId?: string }): Promise<number> {
    const today = this.clock.todayInDhaka();
    const conditions: (SQL | undefined)[] = [
      eq(quotations.status, 'sent'),
      lt(quotations.validUntil, today),
      scope?.dealId ? eq(quotations.dealId, scope.dealId) : undefined,
      scope?.quotationId ? eq(quotations.id, scope.quotationId) : undefined,
    ];
    return this.db.transaction(async (tx) => {
      const expired = await tx
        .update(quotations)
        .set({ status: 'expired' })
        .where(and(...conditions))
        .returning({ id: quotations.id, dealId: quotations.dealId, validUntil: quotations.validUntil });
      await this.audit.record(
        tx,
        expired.map((row) => ({
          entityType: 'quotation' as const,
          entityId: row.id,
          dealId: row.dealId,
          action: 'expired',
          before: { status: 'sent' },
          after: { status: 'expired', valid_until: row.validUntil },
          actorId: null,
        })),
      );
      return expired.length;
    });
  }

  @Cron('5 0 * * *', { name: 'expire-quotations', timeZone: BUSINESS_TIME_ZONE })
  sweep(): Promise<number> {
    return this.expireOverdue();
  }
}
