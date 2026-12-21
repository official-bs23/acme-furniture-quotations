import { ErrorCode } from '../common/messages';
import { DealStage } from '../database/schema';

export const OPEN_STAGES: readonly DealStage[] = ['new', 'qualified', 'proposal'];

export const isClosed = (stage: DealStage): boolean => stage === 'won' || stage === 'lost';

/** A salesperson moves an open deal between the open stages by hand; Won comes only from acceptance, Lost from /lose. */
export function stageChangeError(current: DealStage, next: DealStage): ErrorCode | null {
  if (next === 'won') return 'WON_ONLY_BY_ACCEPTANCE';
  if (isClosed(current)) return 'DEAL_CLOSED';
  return null;
}

/** Sending a quotation moves an earlier open deal to the Proposal stage. */
export function stageAfterSending(current: DealStage): DealStage {
  return current === 'new' || current === 'qualified' ? 'proposal' : current;
}
