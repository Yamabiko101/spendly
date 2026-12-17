import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate } from '../../utils/dates.js';
import { formatCents } from '../../utils/money.js';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * One square per day of the month; brighter = more spending that day.
 * days: [{ day: "2026-11-05", totalCents, count }]
 */
export function CalendarHeatmap({ month, days, onSelectDay }) {
  const { currency } = useAuth();
  const [year, monthNumber] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  // getUTCDay: 0 = Sunday. We start weeks on Monday, so Monday = 0.
  const firstWeekday = (new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay() + 6) % 7;

  const byDay = new Map(days.map((d) => [d.day, d]));
  const max = Math.max(...days.map((d) => d.totalCents), 1);

  const cells = [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push(<span key={`blank-${i}`} className="heat-cell blank" />);
  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = `${month}-${String(day).padStart(2, '0')}`;
    const data = byDay.get(key);
    // sqrt so one huge day (rent) does not make every other day look empty.
    const level = data ? Math.max(Math.ceil(Math.sqrt(data.totalCents / max) * 4), 1) : 0;
    const label = data ? `${formatDate(key)}: ${formatCents(data.totalCents, currency)} (${data.count})` : `${formatDate(key)}: nothing`;
    cells.push(
      <button key={key} type="button" className={`heat-cell level-${level}`} title={label} aria-label={label} onClick={() => onSelectDay?.(key)}>
        {day}
      </button>,
    );
  }

  return (
    <div className="heatmap">
      {WEEKDAYS.map((name, i) => (
        <span key={i} className="heat-weekday">
          {name}
        </span>
      ))}
      {cells}
    </div>
  );
}
