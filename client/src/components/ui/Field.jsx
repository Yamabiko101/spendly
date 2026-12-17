import { cloneElement, useId } from 'react';

/**
 * A label + one input + an optional hint or error.
 *   <Field label="Title" error={errors.title}><input ... /></Field>
 * The label is connected to the input (htmlFor/id), so clicking it focuses the input
 * and tests can find the input with getByLabelText('Title').
 */
export function Field({ label, hint, error, children, className = '' }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const input = cloneElement(children, {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': hint || error ? hintId : undefined,
  });

  return (
    <div className={`field ${error ? 'field-error' : ''} ${className}`}>
      <label htmlFor={id}>{label}</label>
      {input}
      {(error || hint) && (
        <p id={hintId} className={error ? 'field-message error-text' : 'field-message'}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
