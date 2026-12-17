import { useState } from 'react';
import { goalsApi } from '../../api/endpoints.js';
import { Button } from '../../components/ui/Button.jsx';
import { ErrorMessage } from '../../components/ui/Feedback.jsx';
import { Field } from '../../components/ui/Field.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Segmented } from '../../components/ui/Segmented.jsx';
import { ICON_CHOICES } from '../../utils/constants.js';
import { isoToDateInput, todayInput } from '../../utils/dates.js';
import { centsToInput, parseAmountToCents } from '../../utils/money.js';

// Create or edit a savings goal.
export function GoalModal({ goal = null, onClose, onSaved }) {
  const isEditing = goal !== null;
  const [name, setName] = useState(goal?.name ?? '');
  const [icon, setIcon] = useState(goal?.icon ?? '🎯');
  const [target, setTarget] = useState(goal ? centsToInput(goal.targetCents) : '');
  const [deadline, setDeadline] = useState(goal?.deadline ? isoToDateInput(goal.deadline) : '');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const targetCents = parseAmountToCents(target);
    const found = {};
    if (!name.trim()) found.name = 'Give your goal a name';
    if (targetCents === null) found.target = 'Enter how much you want to save';
    if (deadline && deadline <= todayInput()) found.deadline = 'Pick a date in the future';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setError(null);
    try {
      const body = { name: name.trim(), icon, targetCents, deadline: deadline || undefined };
      onSaved(isEditing ? await goalsApi.update(goal.id, body) : await goalsApi.create(body));
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isEditing ? 'Edit goal' : 'New goal'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="goal-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="goal-form" className="form" onSubmit={handleSubmit} noValidate>
        <Field label="Name" error={errors.name}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Emergency fund, new laptop…" />
        </Field>
        <div className="icon-picker" role="radiogroup" aria-label="Icon">
          {ICON_CHOICES.map((choice) => (
            <button key={choice} type="button" role="radio" aria-checked={icon === choice} className={`icon-choice ${icon === choice ? 'active' : ''}`} onClick={() => setIcon(choice)}>
              {choice}
            </button>
          ))}
        </div>
        <div className="form-row">
          <Field label="Target" error={errors.target}>
            <input value={target} onChange={(e) => setTarget(e.target.value)} inputMode="decimal" placeholder="1500" />
          </Field>
          <Field label="Deadline (optional)" error={errors.deadline}>
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </Field>
        </div>
        <ErrorMessage error={error} />
      </form>
    </Modal>
  );
}

// Put money into a goal, or take it out.
export function ContributionModal({ goal, onClose, onSaved }) {
  const [kind, setKind] = useState('deposit');
  const [amount, setAmount] = useState(goal.monthlyNeededCents ? centsToInput(goal.monthlyNeededCents) : '');
  const [note, setNote] = useState('');
  const [error, setError] = useState(null);
  const [fieldError, setFieldError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const amountCents = parseAmountToCents(amount);
    if (amountCents === null) {
      setFieldError('Enter an amount greater than 0');
      return;
    }
    setFieldError(null);
    setSaving(true);
    setError(null);
    try {
      onSaved(await goalsApi.contribute(goal.id, { amountCents, kind, note: note.trim() || undefined }));
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={`${goal.icon} ${goal.name}`}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="contribution-form" loading={saving}>
            {kind === 'deposit' ? 'Add money' : 'Take out'}
          </Button>
        </>
      }
    >
      <form id="contribution-form" className="form" onSubmit={handleSubmit} noValidate>
        <Segmented
          label="Deposit or withdraw"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'deposit', label: 'Add money' },
            { value: 'withdraw', label: 'Take out' },
          ]}
        />
        <Field label="Amount" error={fieldError}>
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
        </Field>
        <Field label="Note">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="optional" maxLength={200} />
        </Field>
        <ErrorMessage error={error} />
      </form>
    </Modal>
  );
}
