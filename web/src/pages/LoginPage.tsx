import { FormEvent, useState } from 'react';
import { useAuth } from '../auth';
import { ErrorMessage } from '../components/ErrorMessage';
import { useAction } from '../components/useLoad';

export function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, busy, run } = useAction();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(() => signIn(email, password));
  };

  return (
    <main className="login">
      <span className="brand-mark brand-mark-large" aria-hidden="true">
        AF
      </span>
      <h1>Acme Furniture quotations</h1>
      <p className="hint">Sign in to work on deals, quotations and approvals.</p>
      <form onSubmit={submit} aria-label="Sign in" className="card">
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="username"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </label>
        <ErrorMessage error={error} />
        <button type="submit" disabled={busy}>
          Sign in
        </button>
      </form>
    </main>
  );
}
