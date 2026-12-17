import { useState } from 'react';
import { groupsApi } from '../../api/endpoints.js';
import { Button } from '../../components/ui/Button.jsx';
import { ErrorMessage } from '../../components/ui/Feedback.jsx';
import { Field } from '../../components/ui/Field.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Segmented } from '../../components/ui/Segmented.jsx';
import { todayInput } from '../../utils/dates.js';
import { formatCents, parseAmountToCents } from '../../utils/money.js';

const SPLIT_OPTIONS = [
  { value: 'equal', label: 'Equally' },
  { value: 'exact', label: 'Exact amounts' },
  { value: 'percent', label: 'Percent' },
];

/**
 * Add a shared expense: who paid, how much, and how to split it.
 * - equal: tick who takes part
 * - exact: type each person's amount (must add up to the total)
 * - percent: type each person's percent (must add up to 100)
 */
export function GroupExpenseModal({ group, onClose, onSaved }) {
  const members = group.members;
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(members[0].id);
  const [date, setDate] = useState(todayInput());
  const [splitType, setSplitType] = useState('equal');
  const [included, setIncluded] = useState(() => new Set(members.map((m) => m.id)));
  const [shareInputs, setShareInputs] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const totalCents = parseAmountToCents(amount) ?? 0;

  // What the user typed for exact/percent, summed, to show "12.00 of 30.00 left".
  const typedSum =
    splitType === 'exact'
      ? members.reduce((sum, m) => sum + (parseAmountToCents(shareInputs[m.id] ?? '') ?? 0), 0)
      : members.reduce((sum, m) => sum + (Number(shareInputs[m.id]) || 0), 0);

  function toggleMember(id) {
    setIncluded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function buildBody() {
    const body = { title: title.trim(), amountCents: totalCents, paidBy, splitType, date };
    if (splitType === 'equal') {
      body.participants = [...included];
    } else if (splitType === 'exact') {
      body.shares = members
        .map((m) => ({ member: m.id, amountCents: parseAmountToCents(shareInputs[m.id] ?? '') ?? 0 }))
        .filter((s) => s.amountCents > 0);
    } else {
      body.shares = members.map((m) => ({ member: m.id, percent: Number(shareInputs[m.id]) || 0 })).filter((s) => s.percent > 0);
    }
    return body;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!title.trim() || totalCents === 0) {
      setError({ message: 'Add a title and an amount' });
      return;
    }
    if (splitType === 'equal' && included.size === 0) {
      setError({ message: 'Choose at least one person for the split' });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      onSaved(await groupsApi.addExpense(group.id, buildBody()));
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  const each = splitType === 'equal' && included.size > 0 ? Math.floor(totalCents / included.size) : 0;

  return (
    <Modal
      title="Add shared expense"
      onClose={onClose}
      size="lg"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="group-expense-form" loading={saving}>
            Add
          </Button>
        </>
      }
    >
      <form id="group-expense-form" className="form" onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <Field label="Title">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Dinner, hotel, taxi…" />
          </Field>
          <Field label="Amount">
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="90.00" />
          </Field>
        </div>
        <div className="form-row">
          <Field label="Paid by">
            <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>

        <Segmented label="How to split" value={splitType} onChange={setSplitType} options={SPLIT_OPTIONS} />

        <div className="share-editor">
          {members.map((m) => (
            <div key={m.id} className="share-row">
              {splitType === 'equal' ? (
                <input type="checkbox" aria-label={`Include ${m.name}`} checked={included.has(m.id)} onChange={() => toggleMember(m.id)} />
              ) : (
                <span />
              )}
              <span>{m.name}</span>
              {splitType === 'equal' ? (
                <span className="muted tabular" style={{ textAlign: 'right' }}>
                  {included.has(m.id) ? `≈ ${formatCents(each, group.currency)}` : '—'}
                </span>
              ) : (
                <input
                  aria-label={`${m.name} ${splitType === 'exact' ? 'amount' : 'percent'}`}
                  inputMode="decimal"
                  placeholder={splitType === 'exact' ? '0.00' : '0 %'}
                  value={shareInputs[m.id] ?? ''}
                  onChange={(e) => setShareInputs((s) => ({ ...s, [m.id]: e.target.value }))}
                />
              )}
            </div>
          ))}
          {splitType === 'exact' && (
            <p className={typedSum === totalCents ? 'muted' : 'error-text'}>
              {formatCents(typedSum, group.currency)} of {formatCents(totalCents, group.currency)}
            </p>
          )}
          {splitType === 'percent' && <p className={typedSum === 100 ? 'muted' : 'error-text'}>{typedSum}% of 100%</p>}
        </div>

        <ErrorMessage error={error} />
      </form>
    </Modal>
  );
}
