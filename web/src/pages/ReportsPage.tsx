import { useState } from 'react';
import { api } from '../api';
import { ErrorMessage } from '../components/ErrorMessage';
import { useLoad } from '../components/useLoad';
import { formatTaka } from '../format';
import { Monthly } from '../types';

export function ReportsPage() {
  const [month, setMonth] = useState('');
  const numbers = useLoad(() => api.get<Monthly>(`/api/v1/reports/monthly${month ? `?month=${month}` : ''}`), month);
  const data = numbers.data;

  return (
    <section>
      <h1>Monthly numbers</h1>
      <label>
        Month
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
      </label>
      <ErrorMessage error={numbers.error} />
      {data && (
        <dl className="numbers" aria-label={`Numbers for ${data.month}`}>
          <div>
            <dt>Deals won</dt>
            <dd>{data.deals_won}</dd>
          </div>
          <div>
            <dt>Won total</dt>
            <dd>{formatTaka(data.won_total)}</dd>
          </div>
          <div>
            <dt>Quotations accepted</dt>
            <dd>
              {data.quotations_accepted} of {data.quotations_sent} sent
            </dd>
          </div>
        </dl>
      )}
    </section>
  );
}
