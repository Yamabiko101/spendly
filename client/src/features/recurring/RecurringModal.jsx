import { useState } from 'react';
import { recurringApi } from '../../api/endpoints.js';
import { Button } from '../../components/ui/Button.jsx';
import { ErrorMessage } from '../../components/ui/Feedback.jsx';
import { Field } from '../../components/ui/Field.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Segmented } from '../../components/ui/Segmented.jsx';
import { FREQUENCIES } from '../../utils/constants.js';
import { isoToDateInput, todayInput } from '../../utils/dates.js';
import { centsToInput, parseAmountToCents } from '../../utils/money.js';

/**
 * Create or edit a recurring rule ("Netflix, 15.49, every month").
 * When editing, frequency and start date cannot change (it would rewrite the history).
 */
export function RecurringModal({ rule = null, categories, onClose, onSaved }) {
  const isEditing = rule !== null;
  const [values, setValues] = useState(() => ({
    type: rule?.type ?? 'expense',
    title: rule?.title ?? '',
    amount: rule ? centsToInput(rule.amountCents) : '',
    category: rule?.category?.id ?? categories.find((c) => c.kind === 'expense')?.id ?? '',
    frequency: rule?.frequency ?? 'monthly',
    interval: String(rule?.interval ?? 1),
    startDate: rule ? isoToDateInput(rule.startDate) : todayInput(),
    endDate: rule?.endDate ? isoToDateInput(rule.endDate) : '',
  }));
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (field, value) => setValues((v) => ({ ...v, [field]: value }));
  const categoriesOfType = categories.filter((c) => c.kind === values.type);

  async function handleSubmit(event) {
    event.preventDefault();
    const amountCents = parseAmountToCents(values.amount);
    const found = {};
    if (!values.title.trim()) found.title = 'Title is required';
    if (amountCents === null) found.amount = 'Enter an amount greater than 0';
    if (values.endDate && values.endDate < values.startDate) found.endDate = 'The end must be after the start';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setError(null);
    try {
      const body = {
        type: values.type,
        title: values.title.trim(),
        amountCents,
        category: values.category,
        endDate: values.endDate || undefined,
      };
      const saved = isEditing
        ? await recurringApi.update(rule.id, body)
        : await recurringApi.create({ ...body, frequency: values.frequency, interval: Number(values.interval), startDate: values.startDate });
      onSaved(saved);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isEditing ? 'Edit recurring' : 'New recurring'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="recurring-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="recurring-form" className="form" onSubmit={handleSubmit} noValidate>
        <Segmented
          label="Type"
          value={values.type}
          onChange={(type) => setValues((v) => ({ ...v, type, category: categories.find((c) => c.kind === type)?.id ?? '' }))}
          options={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
        />
        <Field label="Title" error={errors.title}>
          <input value={values.title} onChange={(e) => set('title', e.target.value)} placeholder="Netflix, rent, salary…" />
        </Field>
        <div className="form-row">
          <Field label="Amount" error={errors.amount}>
            <input value={values.amount} onChange={(e) => set('amount', e.target.value)} inputMode="decimal" placeholder="15.49" />
          </Field>
          <Field label="Category">
            <select value={values.category} onChange={(e) => set('category', e.target.value)}>
              {categoriesOfType.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {!isEditing && (
          <div className="form-row">
            <Field label="Every">
              <select value={values.interval} onChange={(e) => set('interval', e.target.value)}>
                {[1, 2, 3, 4, 6, 12].map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? 'Every' : `Every ${n}`}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Period">
              <select value={values.frequency} onChange={(e) => set('frequency', e.target.value)}>
                {FREQUENCIES.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                    {values.interval !== '1' ? 's' : ''}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        <div className="form-row">
          {!isEditing && (
            <Field label="First payment" hint="Past dates create the missing payments">
              <input type="date" value={values.startDate} onChange={(e) => set('startDate', e.target.value)} />
            </Field>
          )}
          <Field label="Ends (optional)" error={errors.endDate}>
            <input type="date" value={values.endDate} onChange={(e) => set('endDate', e.target.value)} />
          </Field>
        </div>
        <ErrorMessage error={error} />
      </form>
    </Modal>
  );
}
