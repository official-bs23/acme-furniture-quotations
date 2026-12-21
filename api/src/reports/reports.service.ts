import { Inject, Injectable } from '@nestjs/common';
import { and, count, eq, gte, lt, sum } from 'drizzle-orm';
import { Clock } from '../common/clock';
import { dhakaMonthRange } from '../common/dates';
import { validationError } from '../common/errors';
import { fromPoisha } from '../common/money';
import { DATABASE, Database } from '../database/database';
import { deals, quotations } from '../database/schema';
import { resolveMonth } from './report.rules';

export interface MonthlyNumbers {
  month: string;
  deals_won: number;
  won_total: string;
  currency: 'BDT';
  quotations_sent: number;
  quotations_accepted: number;
}

/** What was really sold in a Dhaka calendar month: won deals and accepted-of-sent quotations. */
@Injectable()
export class ReportsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly clock: Clock,
  ) {}

  async monthly(requested?: string): Promise<MonthlyNumbers> {
    const month = resolveMonth(requested, this.clock.todayInDhaka());
    if (month === null) throw validationError([{ field: 'month', code: 'INVALID' }]);
    const { start, end } = dhakaMonthRange(month);
    const [won] = await this.db
      .select({ total: count(), amount: sum(deals.wonAmountPoisha) })
      .from(deals)
      .where(and(eq(deals.stage, 'won'), gte(deals.wonAt, start), lt(deals.wonAt, end)));
    const [sent] = await this.db
      .select({ total: count() })
      .from(quotations)
      .where(and(gte(quotations.sentAt, start), lt(quotations.sentAt, end)));
    const [accepted] = await this.db
      .select({ total: count() })
      .from(quotations)
      .where(and(eq(quotations.status, 'accepted'), gte(quotations.acceptedAt, start), lt(quotations.acceptedAt, end)));
    return {
      month,
      deals_won: won.total,
      won_total: fromPoisha(Number(won.amount ?? 0)),
      currency: 'BDT',
      quotations_sent: sent.total,
      quotations_accepted: accepted.total,
    };
  }
}
