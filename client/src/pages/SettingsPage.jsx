import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { authApi, transactionsApi } from '../api/endpoints.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ErrorMessage } from '../components/ui/Feedback.jsx';
import { Field } from '../components/ui/Field.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ImportCsvModal } from '../features/transactions/ImportCsvModal.jsx';
import { CURRENCIES } from '../utils/constants.js';
import { downloadText } from '../utils/download.js';
import { formatCents } from '../utils/money.js';

function ProfileForm() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [currency, setCurrency] = useState(user.currency);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const { user: updated } = await authApi.updateMe({ name: name.trim(), currency });
      setUser(updated);
      toast.success('Profile saved');
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <Field label="Name">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
      </Field>
      <Field label="Email" hint="The email cannot be changed">
        <input value={user.email} disabled />
      </Field>
      <Field label="Currency" hint={`Example: ${formatCents(123456, currency)}. Only changes how money is shown.`}>
        <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {CURRENCIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <ErrorMessage error={error} />
      <div>
        <Button variant="primary" type="submit" loading={saving}>
          Save profile
        </Button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const { startSession } = useAuth();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (next.length < 8) return setError({ message: 'The new password needs at least 8 characters' });
    if (next !== confirm) return setError({ message: 'The two new passwords are different' });

    setSaving(true);
    setError(null);
    try {
      // The server gives a new token: the old one (and other devices) stop working.
      startSession(await authApi.changePassword({ currentPassword: current, newPassword: next }));
      setCurrent('');
      setNext('');
      setConfirm('');
      toast.success('Password changed. Other devices were logged out.');
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <Field label="Current password">
        <input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </Field>
      <Field label="New password" hint="At least 8 characters">
        <input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <Field label="Repeat new password">
        <input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      <ErrorMessage error={error} />
      <div>
        <Button type="submit" loading={saving}>
          Change password
        </Button>
      </div>
    </form>
  );
}

export function SettingsPage() {
  const { bumpData } = useOutletContext();
  const toast = useToast();
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function exportAll() {
    setExporting(true);
    try {
      downloadText(await transactionsApi.exportCsv({}), 'spendly-all.csv');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid grid-2">
        <Card title="Profile">
          <ProfileForm />
        </Card>
        <div className="stack">
          <Card title="Password">
            <PasswordForm />
          </Card>
          <Card title="Your data">
            <div className="settings-section">
              <p className="muted">Download every transaction as a CSV file, or bring data from another app.</p>
              <div className="row wrap">
                <Button loading={exporting} onClick={exportAll}>
                  Export all (CSV)
                </Button>
                <Button onClick={() => setImporting(true)}>Import CSV</Button>
              </div>
            </div>
          </Card>
          <Card title="Keyboard">
            <p className="muted">
              Press <span className="kbd">N</span> anywhere to add a transaction.
            </p>
          </Card>
        </div>
      </div>

      {importing && (
        <ImportCsvModal
          onClose={() => setImporting(false)}
          onImported={(result) => {
            setImporting(false);
            toast.success(`${result.imported} transactions imported`);
            bumpData();
          }}
        />
      )}
    </>
  );
}
