/** A refused request, with the API's stable code and the fields it named. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: { field: string; message: string }[] = [],
  ) {
    super(message);
  }
}

const TOKENS_KEY = 'acme.tokens';

interface Tokens {
  access_token: string;
  refresh_token: string;
}

export const tokenStore = {
  get: (): Tokens | null => JSON.parse(sessionStorage.getItem(TOKENS_KEY) ?? 'null') as Tokens | null,
  set: (tokens: Tokens) => sessionStorage.setItem(TOKENS_KEY, JSON.stringify(tokens)),
  clear: () => sessionStorage.removeItem(TOKENS_KEY),
};

async function send(method: string, path: string, body?: unknown): Promise<Response> {
  const tokens = tokenStore.get();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (tokens) headers.Authorization = `Bearer ${tokens.access_token}`;
  return fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

/** Swaps the refresh token for a new pair once; false when the session is over. */
async function refresh(): Promise<boolean> {
  const tokens = tokenStore.get();
  if (!tokens) return false;
  const response = await fetch('/api/v1/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: tokens.refresh_token }),
  });
  if (!response.ok) {
    tokenStore.clear();
    return false;
  }
  tokenStore.set((await response.json()) as Tokens);
  return true;
}

async function toError(response: Response): Promise<ApiError> {
  const problem = (await response.json().catch(() => ({}))) as {
    code?: string;
    message?: string;
    errors?: { field: string; message: string }[];
  };
  return new ApiError(
    response.status,
    problem.code ?? 'UNKNOWN',
    problem.message ?? 'Something went wrong.',
    problem.errors ?? [],
  );
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response = await send(method, path, body);
  if (response.status === 401 && tokenStore.get() && (await refresh())) response = await send(method, path, body);
  if (!response.ok) throw await toError(response);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown = {}) => request<T>('POST', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
};
