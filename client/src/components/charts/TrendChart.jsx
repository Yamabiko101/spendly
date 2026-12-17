import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatMonthShort } from '../../utils/dates.js';
import { formatCents } from '../../utils/money.js';

const HEIGHT = 180;
const BAR_GAP = 4;

/**
 * Income vs expenses per month, as pairs of bars (plain SVG, no chart library).
 * data: [{ month, incomeCents, expenseCents }]
 */
export function TrendChart({ data, selectedMonth, onSelect }) {
  const { currency } = useAuth();
  const [hover, setHover] = useState(null);
  const max = Math.max(...data.flatMap((d) => [d.incomeCents, d.expenseCents]), 1);
  const groupWidth = 100 / data.length;
  const active = hover ?? data.find((d) => d.month === selectedMonth) ?? data[data.length - 1];

  return (
    <div className="trend-chart">
      <div className="chart-readout">
        <span className="muted">{formatMonthShort(active.month)}</span>
        <span>
          <span className="legend-dot legend-income" /> {formatCents(active.incomeCents, currency)}
        </span>
        <span>
          <span className="legend-dot legend-expense" /> {formatCents(active.expenseCents, currency)}
        </span>
      </div>
      <svg viewBox={`0 0 100 ${HEIGHT}`} preserveAspectRatio="none" role="img" aria-label="Income and expenses per month">
        {[0.25, 0.5, 0.75].map((line) => (
          <line key={line} x1="0" x2="100" y1={HEIGHT * line} y2={HEIGHT * line} className="chart-grid" vectorEffect="non-scaling-stroke" />
        ))}
        {data.map((d, i) => {
          const x = i * groupWidth;
          const barWidth = (groupWidth - BAR_GAP * 2) / 2;
          const incomeHeight = (d.incomeCents / max) * (HEIGHT - 8);
          const expenseHeight = (d.expenseCents / max) * (HEIGHT - 8);
          const isActive = d.month === active.month;
          return (
            <g
              key={d.month}
              className={`chart-group ${isActive ? 'active' : ''}`}
              onMouseEnter={() => setHover(d)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect?.(d.month)}
            >
              <rect x={x} y="0" width={groupWidth} height={HEIGHT} className="chart-hit" />
              <rect x={x + BAR_GAP} y={HEIGHT - incomeHeight} width={barWidth} height={incomeHeight} rx="1" className="bar-income" />
              <rect x={x + BAR_GAP + barWidth} y={HEIGHT - expenseHeight} width={barWidth} height={expenseHeight} rx="1" className="bar-expense" />
            </g>
          );
        })}
      </svg>
      <div className="chart-labels">
        {data.map((d) => (
          <span key={d.month} className={d.month === active.month ? 'active' : ''}>
            {formatMonthShort(d.month)}
          </span>
        ))}
      </div>
    </div>
  );
}
