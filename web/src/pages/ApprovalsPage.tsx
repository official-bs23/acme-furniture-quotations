import { Link } from 'react-router-dom';
import { api } from '../api';
import { ErrorMessage } from '../components/ErrorMessage';
import { useAction, useLoad } from '../components/useLoad';
import { formatTaka } from '../format';
import { ApprovalItem, Page } from '../types';

export function ApprovalsPage() {
  const queue = useLoad(() => api.get<Page<ApprovalItem>>('/api/v1/approvals?per_page=100'), 'approvals');
  const { error, busy, run } = useAction();
  const approve = (id: string) =>
    void run(() => api.post(`/api/v1/quotations/${id}/approve`)).then((done) => done && queue.reload());

  return (
    <section>
      <h1>Approvals</h1>
      <ErrorMessage error={queue.error ?? error} />
      {queue.data?.data.length === 0 && <p>Nothing is waiting for approval.</p>}
      <table>
        <caption>Quotations above ৳ 1,00,000 waiting for you</caption>
        <thead>
          <tr>
            <th scope="col">Deal</th>
            <th scope="col">Customer</th>
            <th scope="col">Salesperson</th>
            <th scope="col">Total</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {queue.data?.data.map((item) => (
            <tr key={item.quotation_id}>
              <td>
                <Link to={`/quotations/${item.quotation_id}`}>
                  {item.deal.title}, version {item.version}
                </Link>
              </td>
              <td>{item.customer_name}</td>
              <td>{item.salesperson_name}</td>
              <td className="money">{formatTaka(item.total)}</td>
              <td>
                <button type="button" onClick={() => approve(item.quotation_id)} disabled={busy}>
                  Approve {item.deal.title}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
