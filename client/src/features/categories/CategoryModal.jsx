import { useState } from 'react';
import { categoriesApi } from '../../api/endpoints.js';
import { Button } from '../../components/ui/Button.jsx';
import { ErrorMessage } from '../../components/ui/Feedback.jsx';
import { Field } from '../../components/ui/Field.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Segmented } from '../../components/ui/Segmented.jsx';
import { CATEGORY_COLORS, ICON_CHOICES } from '../../utils/constants.js';

// Create or edit a category: name, kind (only when new), color and icon.
export function CategoryModal({ category = null, defaultKind = 'expense', onClose, onSaved }) {
  const isEditing = category !== null;
  const [name, setName] = useState(category?.name ?? '');
  const [kind, setKind] = useState(category?.kind ?? defaultKind);
  const [color, setColor] = useState(category?.color ?? 'blue');
  const [icon, setIcon] = useState(category?.icon ?? '📦');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!name.trim()) {
      setError({ message: 'Name is required' });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const body = { name: name.trim(), color, icon };
      onSaved(isEditing ? await categoriesApi.update(category.id, body) : await categoriesApi.create({ ...body, kind }));
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isEditing ? 'Edit category' : 'New category'}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="category-form" loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="category-form" className="form" onSubmit={handleSubmit} noValidate>
        {!isEditing && (
          <Segmented
            label="Kind"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
            ]}
          />
        )}
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        </Field>
        <div className="color-picker" role="radiogroup" aria-label="Color">
          {CATEGORY_COLORS.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={c} className={`color-swatch color-${c} ${color === c ? 'active' : ''}`} onClick={() => setColor(c)} />
          ))}
        </div>
        <div className="icon-picker" role="radiogroup" aria-label="Icon">
          {ICON_CHOICES.map((choice) => (
            <button key={choice} type="button" role="radio" aria-checked={icon === choice} className={`icon-choice ${icon === choice ? 'active' : ''}`} onClick={() => setIcon(choice)}>
              {choice}
            </button>
          ))}
        </div>
        <ErrorMessage error={error} />
      </form>
    </Modal>
  );
}
