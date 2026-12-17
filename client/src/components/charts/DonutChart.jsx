import { useState } from 'react';
import { Money } from '../ui/Money.jsx';

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Share of each category, as a ring. Each slice is a circle with a dash:
 * the dash length = the slice size, the offset = where the slice starts.
 * items: [{ key, label, valueCents, color }]
 */
export function DonutChart({ items, totalLabel = 'Total' }) {
  const [hover, setHover] = useState(null);
  const total = items.reduce((sum, item) => sum + item.valueCents, 0);
  let offset = 0;

  return (
    <div className="donut">
      <svg viewBox="0 0 100 100" role="img" aria-label="Spending by category">
        <circle cx="50" cy="50" r={RADIUS} className="donut-track" />
        {total > 0 &&
          items.map((item) => {
            const length = (item.valueCents / total) * CIRCUMFERENCE;
            const slice = (
              <circle
                key={item.key}
                cx="50"
                cy="50"
                r={RADIUS}
                className={`donut-slice stroke-${item.color} ${hover && hover.key !== item.key ? 'dim' : ''}`}
                strokeDasharray={`${Math.max(length - 0.6, 0)} ${CIRCUMFERENCE}`}
                strokeDashoffset={-offset}
                onMouseEnter={() => setHover(item)}
                onMouseLeave={() => setHover(null)}
              />
            );
            offset += length;
            return slice;
          })}
      </svg>
      <div className="donut-center">
        <span className="muted">{hover ? hover.label : totalLabel}</span>
        <Money cents={hover ? hover.valueCents : total} compact={total >= 1_000_000} />
      </div>
    </div>
  );
}
