import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { page, renderApp } from '../test/fakeApi';
import { SOFA } from '../test/fixtures';

describe('director screens', () => {
  it('approves a quotation from the queue', async () => {
    let waiting = [
      {
        quotation_id: 'q1',
        version: 1,
        total: '120000.00',
        deal: { id: 'd1', title: 'Bedroom furniture' },
        customer_name: 'Abdur Rahman',
        salesperson_name: 'Tanvir Ahmed',
      },
    ];
    renderApp('/approvals', 'sales_director', {
      'GET /api/v1/approvals': () => page(waiting),
      'POST /api/v1/quotations/q1/approve': () => ((waiting = []), { id: 'q1' }),
    });
    expect(await screen.findByText('৳ 1,20,000.00')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Approve Bedroom furniture' }));
    expect(await screen.findByText('Nothing is waiting for approval.')).toBeInTheDocument();
  });

  it('shows monthly numbers with lakh grouping and changes month', async () => {
    const calls = renderApp('/reports', 'sales_director', {
      'GET /api/v1/reports/monthly': (_body, url) => ({
        month: url.includes('month=') ? '2026-11' : '2026-12',
        deals_won: 7,
        won_total: '420000.00',
        quotations_sent: 18,
        quotations_accepted: 7,
      }),
    });
    expect(await screen.findByText('৳ 4,20,000.00')).toBeInTheDocument();
    expect(screen.getByText('7 of 18 sent')).toBeInTheDocument();
    const month = screen.getByLabelText('Month');
    await userEvent.type(month, '2026-11');
    await waitFor(() => expect(calls.some((c) => c.url.includes('month=2026-11'))).toBe(true));
  });

  it('adds a product and changes a price', async () => {
    const calls = renderApp('/products', 'sales_director', {
      'GET /api/v1/products': page([
        SOFA,
        { ...SOFA, id: 'p9', sku: 'OLD-1', name: 'Old bench', name_bn: null, is_active: false },
      ]),
      'PATCH /api/v1/products/p1': { ...SOFA, unit_price: '65000.00' },
      'POST /api/v1/products': [409, { code: 'DUPLICATE', message: 'This already exists.' }],
    });
    expect(await screen.findByText('(তিন আসনের সোফা)')).toBeInTheDocument();
    expect(screen.getByText('No')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('New price for Three-seat sofa'), '65000.00');
    await userEvent.click(screen.getAllByRole('button', { name: 'Save price' })[0]);
    await waitFor(() => expect(calls.some((c) => c.method === 'PATCH')).toBe(true));
    await userEvent.type(screen.getByLabelText('SKU'), 'SOF-001');
    await userEvent.type(screen.getByLabelText('Name'), 'Sofa');
    await userEvent.type(screen.getByLabelText('Price (৳)'), '1');
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This already exists.');
  });

  it('hides director screens from a salesperson', async () => {
    renderApp('/products', 'salesperson', { 'GET /api/v1/products': page([SOFA]) });
    expect(await screen.findByText('Three-seat sofa')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Approvals' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('SKU')).not.toBeInTheDocument();
  });
});
