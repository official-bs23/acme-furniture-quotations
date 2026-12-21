import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeApi, page, renderApp } from '../test/fakeApi';
import { DEAL, QUOTATION, SOFA } from '../test/fixtures';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../auth';
import { App } from '../App';

describe('sign in', () => {
  it('signs in and opens the deals list', async () => {
    const calls = fakeApi({
      'POST /api/v1/auth/login': { access_token: 'a', refresh_token: 'r' },
      'GET /api/v1/auth/me': {
        id: 'u',
        email: 'tanvir@acme-furniture.example',
        full_name: 'Tanvir Ahmed',
        role: 'salesperson',
      },
      'GET /api/v1/deals': page([DEAL]),
      'GET /api/v1/customers': page([]),
    });
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>,
    );
    await userEvent.type(screen.getByLabelText('Email'), 'tanvir@acme-furniture.example');
    await userEvent.type(screen.getByLabelText('Password'), 'demo-password-1');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('link', { name: DEAL.title })).toBeInTheDocument();
    expect(calls[0].body).toEqual({ email: 'tanvir@acme-furniture.example', password: 'demo-password-1' });
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('shows a refused sign-in', async () => {
    fakeApi({
      'POST /api/v1/auth/login': [401, { code: 'INVALID_CREDENTIALS', message: 'Email or password is wrong.' }],
    });
    render(
      <MemoryRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>,
    );
    await userEvent.type(screen.getByLabelText('Email'), 'x@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is wrong.');
  });
});

describe('deals', () => {
  it('lists deals, filters by stage and opens a new deal for a new customer', async () => {
    const calls = renderApp('/deals', 'salesperson', {
      'GET /api/v1/deals': page([DEAL]),
      'GET /api/v1/customers': page([{ id: 'c1', name: 'Mr Hasan', name_bn: null, phone: '1' }]),
      'POST /api/v1/customers': { id: 'c2' },
      'POST /api/v1/deals': { ...DEAL, id: 'd2' },
      'GET /api/v1/deals/d2': { ...DEAL, id: 'd2', stage: 'new' },
      'GET /api/v1/deals/d2/quotations': [],
      'GET /api/v1/deals/d2/history': page([]),
    });
    expect(await screen.findByText('মোঃ হাসান')).toBeInTheDocument();
    expect(screen.getByText('৳ 80,000.00')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Stage'), 'proposal');
    await waitFor(() => expect(calls.some((c) => c.url.includes('stage=proposal'))).toBe(true));
    await userEvent.type(screen.getByLabelText('New customer name'), 'Shirin');
    await userEvent.type(screen.getByLabelText('New customer phone'), '01711000002');
    await userEvent.type(screen.getByLabelText('Deal title'), 'Dining set');
    await userEvent.type(screen.getByLabelText('Expected amount (৳)'), '90000');
    await userEvent.click(screen.getByRole('button', { name: 'Open deal' }));
    await screen.findByRole('heading', { name: DEAL.title });
    expect(calls.find((c) => c.method === 'POST' && c.url === '/api/v1/deals')?.body).toEqual({
      customer_id: 'c2',
      title: 'Dining set',
      expected_amount: '90000',
    });
  });

  it('shows versions and history and marks a deal lost', async () => {
    const calls = renderApp('/deals/d1', 'salesperson', {
      'GET /api/v1/deals/d1/quotations': [
        { ...QUOTATION, id: 'q2', version: 2, status: 'sent', valid_until: '2026-12-16' },
        { ...QUOTATION, status: 'rejected' },
      ],
      'GET /api/v1/deals/d1/history': page([
        { id: 'h1', entity_type: 'quotation', action: 'expired', actor: null, occurred_at: '2026-12-17T00:00:00.000Z' },
      ]),
      'GET /api/v1/deals/d1': DEAL,
      'POST /api/v1/deals/d1/lose': [
        422,
        { code: 'VALIDATION_FAILED', message: 'Fix', errors: [{ field: 'reason', message: 'Too short' }] },
      ],
    });
    const v2 = await screen.findByTestId('version-2');
    expect(within(v2).getByText('Sent')).toBeInTheDocument();
    expect(within(v2).getByText('16 Dec 2026')).toBeInTheDocument();
    expect(screen.getByText(/by the system/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Reason the deal was lost'), 'no');
    await userEvent.click(screen.getByRole('button', { name: 'Mark lost' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('reason: Too short');
    expect(calls.at(-1)?.body).toEqual({ reason: 'no' });
  });

  it('shows a won deal without actions', async () => {
    renderApp('/deals/d1', 'salesperson', {
      'GET /api/v1/deals/d1/quotations': [],
      'GET /api/v1/deals/d1/history': page([]),
      'GET /api/v1/deals/d1': { ...DEAL, stage: 'won', won_amount: '63000.00', lost_reason: null },
    });
    expect(await screen.findByText('৳ 63,000.00')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New quotation' })).not.toBeInTheDocument();
  });

  it('starts a new quotation from a deal', async () => {
    renderApp('/deals/d1', 'salesperson', {
      'GET /api/v1/deals/d1/quotations': [],
      'GET /api/v1/deals/d1/history': page([]),
      'GET /api/v1/deals/d1': DEAL,
      'POST /api/v1/deals/d1/quotations': { ...QUOTATION, lines: [] },
      'GET /api/v1/quotations/q1': { ...QUOTATION, lines: [] },
      'GET /api/v1/products': page([SOFA]),
    });
    await userEvent.click(await screen.findByRole('button', { name: 'New quotation' }));
    expect(await screen.findByRole('heading', { name: /Quotation version 1/ })).toBeInTheDocument();
  });
});
