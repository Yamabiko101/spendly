import { useState } from 'react';
import { ErrorMessage } from '../../components/ui/Feedback.jsx';
import { Field } from '../../components/ui/Field.jsx';
import { Segmented } from '../../components/ui/Segmented.jsx';
import { isoToDateInput, todayInput } from '../../utils/dates.js';
import { centsToInput, parseAmountToCents } from '../../utils/money.js';
import { TitleInput } from './TitleInput.jsx';

const TYPE_OPTIONS = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

// The values the inputs start with: empty for "new", the transaction's values for "edit".
function initialValues(transaction, categories) {
  if (!transaction) {
    const firstExpense = categories.find((c) => c.kind === 'expense');
    return { type: 'expense', title: '', amount: '', category: firstExpense?.id ?? '', date: todayInput(), tags: '', note: '' };
  }
  return {
    type: transaction.type,
    title: transaction.title,
    amount: centsToInput(transaction.amountCents),
    category: transaction.category?.id ?? '',
    date: isoToDateInput(transaction.date),
    tags: transaction.tags.join(', '),
    note: transaction.note ?? '',
  };
}

// Checks the form before sending it. Returns { field: message }.
export function validateTransaction(values) {
  const errors = {};
  if (values.title.trim() === '') errors.title = 'Title is required';
  if (parseAmountToCents(values.amount) === null) errors.amount = 'Enter an amount greater than 0, like 12.50';
  if (!values.category) errors.category = 'Choose a category';
  if (!values.date) errors.date = 'Choose a date';
  return errors;
}

/**
 * Form to add or edit a transaction.
 * - transaction: the one to edit, or null for a new one
 * - categories: all the user's categories
 * - onSubmit(body): saves; returns a Promise (it can fail with an ApiError)
 */
export function TransactionForm({ transaction = null, categories, onSubmit, formId = 'transaction-form' }) {
  const [values, setValues] = useState(() => initialValues(transaction, categories));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);

  const categoriesOfType = categories.filter((c) => c.kind === values.type && (!c.archived || c.id === values.category));

  function set(field, value) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }

  // Changing the type must also change the category (an expense cannot be "Salary").
  function changeType(type) {
    const first = categories.find((c) => c.kind === type && !c.archived);
    setValues((previous) => ({ ...previous, type, category: first?.id ?? '' }));
  }

  // A suggestion from the history fills the other fields too.
  function applySuggestion(suggestion) {
    setValues((previous) => ({
      ...previous,
      title: suggestion.title,
      type: suggestion.type,
      category: suggestion.category,
      amount: previous.amount || centsToInput(suggestion.amountCents),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validateTransaction(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setServerError(null);
    try {
      await onSubmit({
        type: values.type,
        title: values.title.trim(),
        amountCents: parseAmountToCents(values.amount),
        category: values.category,
        date: values.date,
        tags: values.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
        note: values.note.trim(),
      });
    } catch (err) {
      setServerError(err);
    }
  }

  return (
    <form id={formId} className="form" onSubmit={handleSubmit} noValidate>
      <Segmented label="Type" value={values.type} onChange={changeType} options={TYPE_OPTIONS} />

      <Field label="Title" error={errors.title}>
        <TitleInput value={values.title} onChange={(value) => set('title', value)} onPick={applySuggestion} maxLength={100} autoFocus placeholder="Coffee, rent, salary…" />
      </Field>

      <div className="form-row">
        <Field label="Amount" error={errors.amount}>
          <input value={values.amount} onChange={(e) => set('amount', e.target.value)} inputMode="decimal" placeholder="12.50" />
        </Field>
        <Field label="Date" error={errors.date}>
          <input type="date" value={values.date} onChange={(e) => set('date', e.target.value)} />
        </Field>
      </div>

      <Field label="Category" error={errors.category}>
        <select value={values.category} onChange={(e) => set('category', e.target.value)}>
          {categoriesOfType.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Tags" hint="Separate with commas: work, trip">
        <input value={values.tags} onChange={(e) => set('tags', e.target.value)} placeholder="optional" />
      </Field>

      <Field label="Note">
        <textarea value={values.note} onChange={(e) => set('note', e.target.value)} maxLength={500} rows={2} placeholder="optional" />
      </Field>

      <ErrorMessage error={serverError} />
    </form>
  );
}
