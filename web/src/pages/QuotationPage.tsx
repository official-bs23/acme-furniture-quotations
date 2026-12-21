import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { StatusBadge } from '../components/Badge';
import { ErrorMessage } from '../components/ErrorMessage';
import { useAction, useLoad } from '../components/useLoad';
import { formatDate, formatTaka } from '../format';
import { Page, Product, Quotation, Role } from '../types';
import { LineEditor } from './LineEditor';

export function QuotationPage() {
  const { id = '' } = useParams();
  const { me } = useAuth();
  const quotation = useLoad(() => api.get<Quotation>(`/api/v1/quotations/${id}`), id);

  if (quotation.error) return <ErrorMessage error={quotation.error} />;
  if (!quotation.data) return <p className="loading">Loading quotation…</p>;
  const q = quotation.data;
  const editable = q.status === 'draft' && me?.role === 'salesperson';

  return (
    <section>
      <p>
        <Link to={`/deals/${q.deal_id}`}>Back to the deal</Link>
      </p>
      <h1>
        Quotation version {q.version} <StatusBadge status={q.status} />
      </h1>
      {q.return_note && <p className="note">Returned by the director: {q.return_note}</p>}
      {q.valid_until && <p>Valid until {formatDate(q.valid_until)}</p>}
      {q.rejection_reason && <p>Rejected: {q.rejection_reason}</p>}
      {editable ? <EditLines quotation={q} onSaved={quotation.reload} /> : <Lines quotation={q} />}
      <p className="total">
        Total <strong>{formatTaka(q.total)}</strong>
        {q.needs_approval && <span className="hint"> (above ৳ 1,00,000: needs the director&apos;s approval)</span>}
      </p>
      <Actions quotation={q} role={me?.role ?? 'salesperson'} onDone={quotation.reload} />
    </section>
  );
}

function Lines({ quotation }: { quotation: Quotation }) {
  return (
    <table>
      <caption>Lines</caption>
      <thead>
        <tr>
          <th scope="col">Product</th>
          <th scope="col">Unit price</th>
          <th scope="col">Quantity</th>
          <th scope="col">Line total</th>
        </tr>
      </thead>
      <tbody>
        {quotation.lines.map((line) => (
          <tr key={line.position}>
            <td>{line.product_name}</td>
            <td className="money">{formatTaka(line.unit_price)}</td>
            <td>{line.quantity}</td>
            <td className="money">{formatTaka(line.line_total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function EditLines({ quotation, onSaved }: { quotation: Quotation; onSaved(): void }) {
  const products = useLoad(() => api.get<Page<Product>>('/api/v1/products?active=true&per_page=100'), 'products');
  const { error, busy, run } = useAction();
  const save = (lines: { product_id: string; quantity: number }[]) =>
    void run(() => api.put(`/api/v1/quotations/${quotation.id}/lines`, { lines })).then((done) => done && onSaved());
  return (
    <>
      <LineEditor
        initial={quotation.lines}
        products={products.data?.data ?? []}
        busy={busy}
        onSave={save}
        key={quotation.lines.map((l) => `${l.product_id}:${l.quantity}`).join()}
      />
      <ErrorMessage error={error} />
    </>
  );
}

interface ActionButton {
  action: string;
  label: string;
  roles: Role[];
  when: Quotation['status'][];
  ask?: string;
}

const ACTIONS: ActionButton[] = [
  { action: 'send', label: 'Send to customer', roles: ['salesperson'], when: ['draft', 'approved'] },
  { action: 'submit', label: 'Submit for approval', roles: ['salesperson'], when: ['draft'] },
  { action: 'accept', label: 'Record acceptance', roles: ['salesperson'], when: ['sent'] },
  { action: 'reject', label: 'Record rejection', roles: ['salesperson'], when: ['sent'], ask: 'Reason (optional)' },
  { action: 'approve', label: 'Approve', roles: ['sales_director'], when: ['pending_approval'] },
  { action: 'return', label: 'Return to draft', roles: ['sales_director'], when: ['pending_approval'], ask: 'Note' },
  {
    action: 'revise',
    label: 'Make a new version',
    roles: ['salesperson'],
    when: ['sent', 'rejected', 'expired', 'cancelled', 'approved', 'pending_approval'],
  },
];

function Actions({ quotation, role, onDone }: { quotation: Quotation; role: Role; onDone(): void }) {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const { error, busy, run } = useAction();
  const available = ACTIONS.filter((a) => a.roles.includes(role) && a.when.includes(quotation.status));
  const asks = available.filter((a) => a.ask);

  const act = (button: ActionButton) =>
    void run(async () => {
      const body =
        button.action === 'return' ? { note: text } : button.action === 'reject' && text ? { reason: text } : {};
      const result = await api.post<Quotation>(`/api/v1/quotations/${quotation.id}/${button.action}`, body);
      if (result.id !== quotation.id) navigate(`/quotations/${result.id}`);
      else onDone();
    });

  if (available.length === 0) return null;
  return (
    <div className="card actions">
      {asks.length > 0 && (
        <label>
          {asks.map((a) => a.ask).join(' / ')}
          <input value={text} onChange={(e) => setText(e.target.value)} />
        </label>
      )}
      {available.map((button) => (
        <button key={button.action} type="button" onClick={() => act(button)} disabled={busy}>
          {button.label}
        </button>
      ))}
      <ErrorMessage error={error} />
    </div>
  );
}
