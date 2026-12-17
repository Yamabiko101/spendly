// A row of options where one is selected (like iOS segmented control).
//   <Segmented value={type} onChange={setType} options={[{ value: 'expense', label: 'Expense' }]} />
export function Segmented({ value, onChange, options, label }) {
  return (
    <div className="segmented glass" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          className={value === option.value ? 'active' : ''}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
