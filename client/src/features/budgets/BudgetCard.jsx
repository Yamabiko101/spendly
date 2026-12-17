import { IconButton } from '../../components/ui/Button.jsx';
import { CategoryIcon } from '../../components/ui/CategoryBadge.jsx';
import { Money } from '../../components/ui/Money.jsx';
import { ProgressBar } from '../../components/ui/ProgressBar.jsx';

const STATUS_TEXT = { ok: 'On track', warning: 'Almost there', over: 'Over budget' };

/**
 * One budget: spent / limit, a bar, the status and the forecast.
 * dayMarker: where "today" is in the month (percent), to compare with the bar.
 */
export function BudgetCard({ budget, dayMarker, onEdit, onDelete }) {
  return (
    <article className="card glass budget-card">
      <div className="row-between">
        <div className="row">
          <CategoryIcon category={budget.category} />
          <div className="list-main">
            <span>{budget.category.name}</span>
            <span className={`list-sub status-${budget.status}`}>{STATUS_TEXT[budget.status]}</span>
          </div>
        </div>
        <div className="row" style={{ gap: 2 }}>
          <IconButton label={`Edit ${budget.category.name} budget`} onClick={() => onEdit(budget)}>
            ✎
          </IconButton>
          <IconButton label={`Delete ${budget.category.name} budget`} onClick={() => onDelete(budget)}>
            🗑
          </IconButton>
        </div>
      </div>

      <div>
        <span className="budget-spent">
          <Money cents={budget.spentCents} />
        </span>{' '}
        <span className="muted">
          of <Money cents={budget.limitCents} />
        </span>
      </div>

      <ProgressBar percent={budget.percentUsed} tone={budget.status} marker={dayMarker} label={`${budget.category.name}: ${Math.round(budget.percentUsed)}% used`} />

      <div className="budget-numbers">
        <span>{Math.round(budget.percentUsed)}% used</span>
        <span>
          {budget.remainingCents >= 0 ? (
            <>
              <Money cents={budget.remainingCents} /> left
            </>
          ) : (
            <span className="negative">
              <Money cents={-budget.remainingCents} /> over
            </span>
          )}
        </span>
      </div>

      {budget.forecastOver && (
        <p className="forecast">
          At this pace you will spend about <Money cents={budget.forecastCents} /> this month.
        </p>
      )}
    </article>
  );
}
