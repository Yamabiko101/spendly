import { Link } from 'react-router';
import { CategoryIcon } from '../../components/ui/CategoryBadge.jsx';
import { EmptyState } from '../../components/ui/Feedback.jsx';
import { Money } from '../../components/ui/Money.jsx';
import { ProgressBar } from '../../components/ui/ProgressBar.jsx';
import { formatDate, relativeDay } from '../../utils/dates.js';
import { formatPercent } from '../../utils/money.js';

const INSIGHT_ICONS = { good: '✓', warning: '!', info: 'i' };

// Plain-English observations from the server ("Food is 40% above your average").
export function InsightList({ insights }) {
  if (insights.length === 0) {
    return <p className="muted">Nothing unusual this month. Keep going.</p>;
  }
  return (
    <ul className="list">
      {insights.map((insight, index) => (
        <li key={`${insight.type}-${index}`} className={`insight insight-${insight.severity}`}>
          <span className="insight-icon" aria-hidden="true">
            {insight.category?.icon ?? INSIGHT_ICONS[insight.severity]}
          </span>
          <span>{insight.message}</span>
        </li>
      ))}
    </ul>
  );
}

// Category share list next to the donut.
export function BreakdownList({ items }) {
  return (
    <div className="breakdown-list">
      {items.map((row) => (
        <div key={row.category.id} className="breakdown-row">
          <span>
            {row.category.icon} {row.category.name}
          </span>
          <Money cents={row.totalCents} />
          <span className="list-sub">
            <span>{Math.round(row.share)}% of spending</span>
            {row.changePercent !== null && (
              <span className={row.changePercent > 15 ? 'negative' : row.changePercent < -15 ? 'positive' : ''}>
                {formatPercent(row.changePercent, { signed: true })} vs avg
              </span>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

export function UpcomingList({ items }) {
  if (items.length === 0) {
    return <EmptyState icon="🗓️" title="Nothing due in the next 2 weeks" />;
  }
  return (
    <ul className="list">
      {items.slice(0, 6).map((payment) => (
        <li key={`${payment.rule}-${payment.date}`} className="list-row">
          <CategoryIcon category={payment.category} size={32} />
          <div className="list-main">
            <span>{payment.title}</span>
            <span className="list-sub">{relativeDay(payment.date)}</span>
          </div>
          <Money cents={payment.amountCents} type={payment.type} />
        </li>
      ))}
    </ul>
  );
}

export function BudgetSummary({ budgets }) {
  if (budgets.items.length === 0) {
    return (
      <EmptyState icon="◔" title="No budgets yet" action={<Link to="/budgets">Create a budget</Link>}>
        Budgets warn you before you overspend.
      </EmptyState>
    );
  }
  return (
    <div className="stack">
      {budgets.items.map((budget) => (
        <div key={budget.id} className="stack" style={{ gap: 6 }}>
          <div className="row-between">
            <span>
              {budget.category.icon} {budget.category.name}
            </span>
            <span className="muted tabular">
              <Money cents={budget.spentCents} /> / <Money cents={budget.limitCents} />
            </span>
          </div>
          <ProgressBar percent={budget.percentUsed} tone={budget.status} label={`${budget.category.name} budget`} />
        </div>
      ))}
    </div>
  );
}

export function GoalsSummary({ goals }) {
  if (goals.length === 0) {
    return <EmptyState icon="🎯" title="No goals yet" action={<Link to="/goals">Create a goal</Link>} />;
  }
  return (
    <div className="stack">
      {goals.map((goal) => (
        <div key={goal.id} className="stack" style={{ gap: 6 }}>
          <div className="row-between">
            <span>
              {goal.icon} {goal.name}
            </span>
            <span className="muted">{Math.round(goal.percent)}%</span>
          </div>
          <ProgressBar percent={goal.percent} tone={goal.completed ? 'good' : 'blue'} label={goal.name} />
        </div>
      ))}
    </div>
  );
}

export function BiggestList({ items }) {
  if (items.length === 0) return <p className="muted">No expenses this month.</p>;
  return (
    <ul className="list">
      {items.map((t) => (
        <li key={t.id} className="list-row">
          <CategoryIcon category={t.category} size={32} />
          <div className="list-main">
            <span>{t.title}</span>
            <span className="list-sub">{formatDate(t.date)}</span>
          </div>
          <Money cents={t.amountCents} />
        </li>
      ))}
    </ul>
  );
}
