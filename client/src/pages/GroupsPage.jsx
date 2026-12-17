import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { groupsApi } from '../api/endpoints.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { EmptyState, ErrorMessage, Spinner } from '../components/ui/Feedback.jsx';
import { Field } from '../components/ui/Field.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Money } from '../components/ui/Money.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CURRENCIES, ICON_CHOICES } from '../utils/constants.js';

function NewGroupModal({ onClose, onCreated }) {
  const { currency: userCurrency } = useAuth();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('👥');
  const [currency, setCurrency] = useState(userCurrency);
  const [members, setMembers] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const names = members.split(',').map((n) => n.trim()).filter(Boolean);
    if (!name.trim() || names.length === 0) {
      setError({ message: 'Add a name and at least one friend' });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await groupsApi.create({ name: name.trim(), icon, currency, members: names.map((n) => ({ name: n })) });
      onCreated(result.group);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title="New group"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="group-form" loading={saving}>
            Create
          </Button>
        </>
      }
    >
      <form id="group-form" className="form" onSubmit={handleSubmit} noValidate>
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Trip to Cusco, Flat 4B…" />
        </Field>
        <div className="icon-picker" role="radiogroup" aria-label="Icon">
          {ICON_CHOICES.slice(10).map((choice) => (
            <button key={choice} type="button" role="radio" aria-checked={icon === choice} className={`icon-choice ${icon === choice ? 'active' : ''}`} onClick={() => setIcon(choice)}>
              {choice}
            </button>
          ))}
        </div>
        <Field label="Friends" hint="Names separated by commas. You are added automatically.">
          <input value={members} onChange={(e) => setMembers(e.target.value)} placeholder="Ana, Luis, Sofía" />
        </Field>
        <Field label="Currency">
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <ErrorMessage error={error} />
      </form>
    </Modal>
  );
}

export function GroupsPage() {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useApi(() => groupsApi.list(), []);
  const [creating, setCreating] = useState(false);

  if (loading && !data) return <Spinner />;
  const groups = data?.items ?? [];

  return (
    <>
      <PageHeader
        title="Split bills"
        subtitle="Share costs with friends and roommates. Spendly finds the fewest payments to settle up."
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            + New group
          </Button>
        }
      />
      <ErrorMessage error={error} onRetry={reload} />

      {data && groups.length === 0 && (
        <Card>
          <EmptyState icon="⚇" title="No groups yet" action={<Button variant="primary" onClick={() => setCreating(true)}>Create a group</Button>}>
            Going on a trip or sharing a flat? Add who paid what and see who owes whom.
          </EmptyState>
        </Card>
      )}

      <div className="grid grid-3">
        {groups.map((group) => (
          <Link key={group.id} to={`/groups/${group.id}`} className="card glass group-card">
            <span className="group-icon" aria-hidden="true">
              {group.icon}
            </span>
            <h3>{group.name}</h3>
            <div className="members">
              {group.members.map((m) => (
                <span key={m.id} className="chip">
                  {m.name}
                </span>
              ))}
            </div>
            <span className="muted">
              <Money cents={group.spentCents} currency={group.currency} /> · {group.expenseCount} expenses
            </span>
          </Link>
        ))}
      </div>

      {creating && <NewGroupModal onClose={() => setCreating(false)} onCreated={(group) => navigate(`/groups/${group.id}`)} />}
    </>
  );
}
