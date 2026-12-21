import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { page, renderApp } from '../test/fakeApi';
import { QUOTATION, SOFA } from '../test/fixtures';

describe('quotation editor', () => {
  it('adds a line, saves it and shows the need for approval when sending', async () => {
    let saved = QUOTATION;
    const calls = renderApp('/quotations/q1', 'salesperson', {
      'GET /api/v1/quotations/q1': () => saved,
      'GET /api/v1/products': page([SOFA, { ...SOFA, id: 'p2', name: 'Cushion', unit_price: '1500.00' }]),
      'PUT /api/v1/quotations/q1/lines': (body) => {
        saved = { ...QUOTATION, total: '120000.00', needs_approval: true };
        return { body };
      },
      'POST /api/v1/quotations/q1/send': [
        409,
        { code: 'APPROVAL_REQUIRED', message: "This quotation is above ৳ 1,00,000 and needs the director's approval." },
      ],
    });
    await screen.findByRole('heading', { name: /Quotation version 1/ });
    await userEvent.click(screen.getByRole('button', { name: 'Add line' }));
    await userEvent.selectOptions(screen.getByLabelText('Product for line 2'), 'p2');
    await userEvent.clear(screen.getByLabelText('Quantity for line 1'));
    await userEvent.type(screen.getByLabelText('Quantity for line 1'), '2');
    await userEvent.click(screen.getByRole('button', { name: 'Save lines' }));
    await waitFor(() => expect(screen.getByText('৳ 1,20,000.00')).toBeInTheDocument());
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({
      lines: [
        { product_id: 'p1', quantity: 2 },
        { product_id: 'p2', quantity: 1 },
      ],
    });
    expect(screen.getByText(/needs the director's approval/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Send to customer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('needs the director');
    await userEvent.click(screen.getByRole('button', { name: 'Remove line 2' }));
    expect(screen.queryByLabelText('Product for line 2')).not.toBeInTheDocument();
  });

  it('records acceptance and rejection of a sent quotation', async () => {
    let current = { ...QUOTATION, status: 'sent' as const, valid_until: '2026-12-16' };
    const calls = renderApp('/quotations/q1', 'salesperson', {
      'GET /api/v1/quotations/q1': () => current,
      'POST /api/v1/quotations/q1/reject': (body) =>
        (current = { ...current, status: 'rejected', rejection_reason: (body as { reason: string }).reason } as never),
      'POST /api/v1/quotations/q1/revise': { ...QUOTATION, id: 'q2', version: 2 },
      'GET /api/v1/quotations/q2': { ...QUOTATION, id: 'q2', version: 2, return_note: null },
      'GET /api/v1/products': page([SOFA]),
    });
    expect(await screen.findByText('Valid until 16 Dec 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Record acceptance' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Reason (optional)'), 'Too costly');
    await userEvent.click(screen.getByRole('button', { name: 'Record rejection' }));
    expect(await screen.findByText('Rejected: Too costly')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Make a new version' }));
    expect(await screen.findByRole('heading', { name: /Quotation version 2/ })).toBeInTheDocument();
    expect(calls.find((c) => c.url.endsWith('/reject'))?.body).toEqual({ reason: 'Too costly' });
  });

  it('lets the director approve or return with a note', async () => {
    const calls = renderApp('/quotations/q1', 'sales_director', {
      'GET /api/v1/quotations/q1': {
        ...QUOTATION,
        status: 'pending_approval',
        needs_approval: true,
        return_note: 'Old note',
      },
      'POST /api/v1/quotations/q1/return': { ...QUOTATION, status: 'draft' },
    });
    expect(await screen.findByText('Returned by the director: Old note')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save lines' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Note'), 'Check the table price');
    await userEvent.click(screen.getByRole('button', { name: 'Return to draft' }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/return'))).toBe(true));
    expect(calls.find((c) => c.url.endsWith('/return'))?.body).toEqual({ note: 'Check the table price' });
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
  });

  it('shows an unknown quotation as an error', async () => {
    renderApp('/quotations/zz', 'salesperson', {
      'GET /api/v1/quotations/zz': [404, { code: 'NOT_FOUND', message: 'We could not find that.' }],
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not find that.');
  });
});
