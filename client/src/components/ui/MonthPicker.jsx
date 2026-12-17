import { addMonths, currentMonth, formatMonth } from '../../utils/dates.js';
import { IconButton } from './Button.jsx';

// ‹ November 2026 › with a "This month" shortcut.
export function MonthPicker({ month, onChange }) {
  const isCurrent = month === currentMonth();
  return (
    <div className="month-picker glass">
      <IconButton label="Previous month" onClick={() => onChange(addMonths(month, -1))}>
        ‹
      </IconButton>
      <span className="month-label" aria-live="polite">
        {formatMonth(month)}
      </span>
      <IconButton label="Next month" onClick={() => onChange(addMonths(month, 1))}>
        ›
      </IconButton>
      {!isCurrent && (
        <button type="button" className="link-button" onClick={() => onChange(currentMonth())}>
          Today
        </button>
      )}
    </div>
  );
}
