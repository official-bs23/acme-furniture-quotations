import { STAGE_LABELS, STATUS_LABELS } from '../format';
import { DealStage, QuotationStatus } from '../types';

export function StageBadge({ stage }: { stage: DealStage }) {
  return <span className={`badge badge-${stage}`}>{STAGE_LABELS[stage]}</span>;
}

export function StatusBadge({ status }: { status: QuotationStatus }) {
  return <span className={`badge badge-${status.replace('_', '-')}`}>{STATUS_LABELS[status]}</span>;
}
