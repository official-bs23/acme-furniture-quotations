import { FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { StageBadge, StatusBadge } from '../components/Badge';
import { ErrorMessage } from '../components/ErrorMessage';
import { useAction, useLoad } from '../components/useLoad';
import { formatDate, formatTaka, formatTime } from '../format';
import { Deal, HistoryItem, Page, Quotation } from '../types';

export function DealPage() {
  const { id = '' } = useParams();
  const { me } = useAuth();
  const deal = useLoad(() => api.get<Deal>(`/api/v1/deals/${id}`), id);
  const quotations = useLoad(() => api.get<Quotation[]>(`/api/v1/deals/${id}/quotations`), id);
  const history = useLoad(() => api.get<Page<HistoryItem>>(`/api/v1/deals/${id}/history?per_page=50`), id);
  const reload = () => [deal, quotations, history].forEach((item) => item.reload());

  if (deal.error) return <ErrorMessage error={deal.error} />;
  if (!deal.data) return <p className="loading">Loading deal…</p>;
  const open = deal.data.stage !== 'won' && deal.data.stage !== 'lost';
  const canChange = open && me?.role === 'salesperson';

  return (
    <section>
      <h1>{deal.data.title}</h1>
      <dl className="facts card">
        <dt>Customer</dt>
        <dd>{deal.data.customer.name}</dd>
        <dt>Stage</dt>
        <dd>
          <StageBadge stage={deal.data.stage} />
        </dd>
        <dt>Expected</dt>
        <dd>{formatTaka(deal.data.expected_amount)}</dd>
        {deal.data.won_amount && (
          <>
            <dt>Won for</dt>
            <dd>{formatTaka(deal.data.won_amount)}</dd>
          </>
        )}
        {deal.data.lost_reason && (
          <>
            <dt>Lost because</dt>
            <dd>{deal.data.lost_reason}</dd>
          </>
        )}
      </dl>
      <Versions quotations={quotations.data ?? []} />
      {canChange && <DealActions dealId={id} onChange={reload} />}
      <History items={history.data?.data ?? []} />
    </section>
  );
}

function Versions({ quotations }: { quotations: Quotation[] }) {
  return (
    <table>
      <caption>Quotation versions</caption>
      <thead>
        <tr>
          <th scope="col">Version</th>
          <th scope="col">Status</th>
          <th scope="col">Total</th>
          <th scope="col">Valid until</th>
        </tr>
      </thead>
      <tbody>
        {quotations.length === 0 && (
          <tr>
            <td colSpan={4} className="empty">
              No quotations yet
            </td>
          </tr>
        )}
        {quotations.map((quotation) => (
          <tr key={quotation.id} data-testid={`version-${quotation.version}`}>
            <td>
              <Link to={`/quotations/${quotation.id}`}>Version {quotation.version}</Link>
            </td>
            <td>
              <StatusBadge status={quotation.status} />
            </td>
            <td className="money">{formatTaka(quotation.total)}</td>
            <td>{formatDate(quotation.valid_until)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DealActions({ dealId, onChange }: { dealId: string; onChange(): void }) {
  const navigate = useNavigate();
  const [reason, setReason] = useState('');
  const { error, busy, run } = useAction();

  const newQuotation = () =>
    void run(async () => {
      const created = await api.post<Quotation>(`/api/v1/deals/${dealId}/quotations`, { lines: [] });
      navigate(`/quotations/${created.id}`);
    });

  const lose = (event: FormEvent) => {
    event.preventDefault();
    void run(() => api.post(`/api/v1/deals/${dealId}/lose`, { reason })).then((done) => done && onChange());
  };

  return (
    <div className="card">
      <button type="button" onClick={newQuotation} disabled={busy}>
        New quotation
      </button>
      <form onSubmit={lose} aria-label="Mark deal lost" className="inline">
        <label>
          Reason the deal was lost
          <input value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <button type="submit" className="danger" disabled={busy}>
          Mark lost
        </button>
      </form>
      <ErrorMessage error={error} />
    </div>
  );
}

function History({ items }: { items: HistoryItem[] }) {
  return (
    <section aria-labelledby="history-title">
      <h2 id="history-title">History</h2>
      <ol className="history">
        {items.map((item) => (
          <li key={item.id}>
            <time dateTime={item.occurred_at}>{formatTime(item.occurred_at)}</time> {item.entity_type} {item.action} by{' '}
            {item.actor?.full_name ?? 'the system'}
          </li>
        ))}
      </ol>
    </section>
  );
}
