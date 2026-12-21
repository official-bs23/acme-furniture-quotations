import { render } from '@testing-library/react';
import { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { tokenStore } from '../api';
import { App } from '../App';
import { AuthProvider } from '../auth';
import { Role } from '../types';

type Reply = object | string | number | boolean | null;
type Handler = (body: unknown, url: string) => Reply;
export type Routes = Record<string, Reply | Handler>;

export interface Call {
  method: string;
  url: string;
  body: unknown;
}

const isStatusReply = (value: unknown): value is [number, unknown] =>
  Array.isArray(value) && value.length === 2 && typeof value[0] === 'number';

/**
 * Answers fetch from a table of "METHOD /path" keys (the longest matching prefix wins) and records every call.
 * A value is the JSON body, a [status, body] pair or a function of the request body.
 */
export function fakeApi(routes: Routes): Call[] {
  const calls: Call[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, url, body });
    const key = Object.keys(routes)
      .filter((route) => `${method} ${url}`.startsWith(route))
      .sort((a, b) => b.length - a.length)[0];
    if (!key) return new Response(JSON.stringify({ code: 'NOT_FOUND', message: 'No fake route' }), { status: 404 });
    const value = routes[key];
    const reply = typeof value === 'function' ? (value as Handler)(body, url) : value;
    const [status, json] = isStatusReply(reply) ? reply : [200, reply];
    return new Response(status === 204 ? null : JSON.stringify(json), { status });
  });
  return calls;
}

export const ME = {
  salesperson: {
    id: 'u-sales',
    email: 'tanvir@acme-furniture.example',
    full_name: 'Tanvir Ahmed',
    role: 'salesperson',
  },
  sales_director: {
    id: 'u-dir',
    email: 'nusrat@acme-furniture.example',
    full_name: 'Nusrat Jahan',
    role: 'sales_director',
  },
};

/** The whole app at `path`, signed in as `role`, with the API answered by `routes`. */
export function renderApp(path: string, role: Role, routes: Routes): Call[] {
  tokenStore.set({ access_token: 'access', refresh_token: 'refresh' });
  const calls = fakeApi({ 'GET /api/v1/auth/me': ME[role], ...routes });
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
  return calls;
}

export function page<T>(items: T[]) {
  return { data: items, meta: { page: 1, per_page: 20, total: items.length, total_pages: 1 } };
}

export const renderPlain = (ui: ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);
