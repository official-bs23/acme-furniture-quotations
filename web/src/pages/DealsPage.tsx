import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { StageBadge } from '../components/Badge';
import { ErrorMessage } from '../components/ErrorMessage';
import { useAction, useLoad } from '../components/useLoad';
import { formatTaka, STAGE_LABELS } from '../format';
import { Customer, Deal, DealStage, Page } from '../types';

export function DealsPage() {
  const { me } = useAuth();
  const [stage, setStage] = useState('');
  const [q, setQ] = useState('');
  const query = new URLSearchParams({ per_page: '50', ...(stage && { stage }), ...(q && { q }) }).toString();
  const deals = useLoad(() => api.get<Page<Deal>>(`/api/v1/deals?${query}`), query);

  return (
    <section>
      <h1>Deals</h1>
      <div className="filters">
        <label>
          Stage
          <select value={stage} onChange={(e) => setStage(e.target.value)}>
            <option value="">All stages</option>
            {Object.entries(STAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Search title or customer
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      <ErrorMessage error={deals.error} />
      <table>
        <caption>{deals.data ? `${deals.data.meta.total} deals` : 'Loading deals'}</caption>
        <thead>
          <tr>
            <th scope="col">Deal</th>
            <th scope="col">Customer</th>
            <th scope="col">Salesperson</th>
            <th scope="col">Stage</th>
            <th scope="col">Expected</th>
          </tr>
        </thead>
        <tbody>
          {deals.data?.data.map((deal) => (
            <tr key={deal.id}>
              <td>
                <Link to={`/deals/${deal.id}`}>{deal.title}</Link>
              </td>
              <td>{deal.customer.name_bn ?? deal.customer.name}</td>
              <td>{deal.salesperson.full_name}</td>
              <td>
                <StageBadge stage={deal.stage as DealStage} />
              </td>
              <td className="money">{formatTaka(deal.expected_amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {me?.role === 'salesperson' && <NewDeal />}
    </section>
  );
}

function NewDeal() {
  const navigate = useNavigate();
  const customers = useLoad(() => api.get<Page<Customer>>('/api/v1/customers?per_page=100'), 'customers');
  const [form, setForm] = useState({ customer_id: '', title: '', expected_amount: '', name: '', phone: '' });
  const { error, busy, run } = useAction();
  const set = (field: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [field]: e.target.value });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const customerId =
        form.customer_id || (await api.post<Customer>('/api/v1/customers', { name: form.name, phone: form.phone })).id;
      const deal = await api.post<Deal>('/api/v1/deals', {
        customer_id: customerId,
        title: form.title,
        expected_amount: form.expected_amount,
      });
      navigate(`/deals/${deal.id}`);
    });
  };

  return (
    <form onSubmit={submit} aria-label="New deal" className="card form-grid">
      <h2>New deal</h2>
      <label>
        Customer
        <select value={form.customer_id} onChange={set('customer_id')}>
          <option value="">A new customer</option>
          {customers.data?.data.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
            </option>
          ))}
        </select>
      </label>
      {!form.customer_id && (
        <>
          <label>
            New customer name
            <input value={form.name} onChange={set('name')} />
          </label>
          <label>
            New customer phone
            <input value={form.phone} onChange={set('phone')} inputMode="tel" />
          </label>
        </>
      )}
      <label>
        Deal title
        <input value={form.title} onChange={set('title')} required />
      </label>
      <label>
        Expected amount (৳)
        <input value={form.expected_amount} onChange={set('expected_amount')} inputMode="decimal" required />
      </label>
      <ErrorMessage error={error} />
      <button type="submit" disabled={busy}>
        Open deal
      </button>
    </form>
  );
}
