import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Button } from '../components/ui/Button.jsx';
import { ErrorMessage } from '../components/ui/Feedback.jsx';
import { Field } from '../components/ui/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Only for local development: the account created by the server seed.
const DEMO = { email: 'demo@spendly.dev', password: 'demo1234' };

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  // After login, go back to the page the user wanted (RequireAuth saved it).
  const goTo = location.state?.from ?? '/';

  async function submit(credentials) {
    setBusy(true);
    setError(null);
    try {
      await login(credentials);
      navigate(goTo, { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError({ message: 'Enter your email and password' });
      return;
    }
    submit({ email: email.trim(), password });
  }

  return (
    <div className="auth-page">
      <div className="auth-card glass">
        <h1>Spendly</h1>
        <p className="muted">Log in to see where your money goes.</p>
        <form onSubmit={handleSubmit} noValidate>
          <Field label="Email">
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password">
            <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <ErrorMessage error={error} />
          <Button variant="primary" size="lg" type="submit" loading={busy}>
            Log in
          </Button>
          {import.meta.env.DEV && (
            <>
              <div className="divider">or</div>
              <Button size="lg" onClick={() => submit(DEMO)} disabled={busy}>
                Try the demo account
              </Button>
            </>
          )}
        </form>
        <p className="auth-foot">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
