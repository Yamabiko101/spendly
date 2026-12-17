import { useState } from 'react';
import { budgetsApi } from '../../api/endpoints.js';
import { Button } from '../../components/ui/Button.jsx';
import { ErrorMessage } from '../../components/ui/Feedback.jsx';
import { Field } from '../../components/ui/Field.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { centsToInput, parseAmountToCents } from '../../utils/money.js';

/**
 * Create or edit a budget. For a new one you pick the category;
 * `available` are the expense categories that do not have a budget yet.
 */
export function BudgetModal({ budget = null, available = [], initial = {}, onClose, onSaved }) {
  const isEditing = budget !== null;
  const [category, setCategory] = useState(initial.category ?? available[0]?.id ?? '');
  const [limit, setLimit] = useState(budget ? centsToInput(budget.limitCents) : initial.limit ?? '');
  const [alertPercent, setAlertPercent] = useState(String(budget?.alertPercent ?? 80));
  const [error, setError] = useState(null);
  const [fieldError, setFieldError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const limitCents = parseAmountToCents(limit);
    if (limitCents === null) {
      setFieldError('Enter a monthly limit, like 400');
      return;
    }
    setFieldError(null);
    setSaving(true);
    setError(null);
    try {
      const body = { limitCents, alertPercent: Number(alertPercent) };
      const saved = isEditing ? await budgetsApi.update(budget.id, body) : await budgetsApi.create({ ...body, category });
      onSaved(saved);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isEditing ? `${budget.category.icon} ${budget.category.name} budget` : 'New budget'}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="budget-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="budget-form" className="form" onSubmit={handleSubmit} noValidate>
        {!isEditing && (
          <Field label="Category">
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {available.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Monthly limit" error={fieldError}>
          <input value={limit} onChange={(e) => setLimit(e.target.value)} inputMode="decimal" placeholder="400" />
        </Field>
        <Field label={`Warn me at ${alertPercent}%`}>
          <input type="range" min="50" max="100" step="5" value={alertPercent} onChange={(e) => setAlertPercent(e.target.value)} />
        </Field>
        <ErrorMessage error={error} />
      </form>
    </Modal>
  );
}
