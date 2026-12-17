import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '../components/ui/Button.jsx';
import { ErrorMessage } from '../components/ui/Feedback.jsx';
import { Field } from '../components/ui/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Checks the form before sending it. Returns { field: message }.
export function validateRegister({ name, email, password }) {
  const errors = {};
  if (!name.trim()) errors.name = 'Tell us your name';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter a valid email';
  if (password.length < 8) errors.password = 'Use at least 8 characters';
  return errors;
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (field) => (event) => setValues((v) => ({ ...v, [field]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validateRegister(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    setError(null);
    try {
      await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card glass">
        <h1>Create account</h1>
        <p className="muted">It takes 20 seconds. Default categories are ready for you.</p>
        <form onSubmit={handleSubmit} noValidate>
          <Field label="Name" error={errors.name}>
            <input autoComplete="name" value={values.name} onChange={set('name')} />
          </Field>
          <Field label="Email" error={errors.email}>
            <input type="email" autoComplete="email" value={values.email} onChange={set('email')} />
          </Field>
          <Field label="Password" error={errors.password} hint="At least 8 characters">
            <input type="password" autoComplete="new-password" value={values.password} onChange={set('password')} />
          </Field>
          <ErrorMessage error={error} />
          <Button variant="primary" size="lg" type="submit" loading={busy}>
            Create account
          </Button>
        </form>
        <p className="auth-foot">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
