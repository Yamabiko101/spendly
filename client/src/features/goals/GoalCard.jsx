import { useState } from 'react';
import { Button, IconButton } from '../../components/ui/Button.jsx';
import { Money } from '../../components/ui/Money.jsx';
import { ProgressBar } from '../../components/ui/ProgressBar.jsx';
import { formatDate } from '../../utils/dates.js';

/**
 * One savings goal: amount saved, progress, deadline, how much per month,
 * and the list of contributions (open with "History").
 */
export function GoalCard({ goal, onContribute, onEdit, onDelete, onArchive, onDeleteContribution }) {
  const [showHistory, setShowHistory] = useState(false);

  return (
    <article className="card glass goal-card">
      <div className="row-between">
        <div className="goal-head">
          <span className="goal-icon" aria-hidden="true">
            {goal.icon}
          </span>
          <div className="list-main">
            <h3>{goal.name}</h3>
            <span className="list-sub">
              {goal.completed ? 'Completed 🎉' : goal.deadline ? `By ${formatDate(goal.deadline, { withYear: true })}` : 'No deadline'}
            </span>
          </div>
        </div>
        <div className="row" style={{ gap: 2 }}>
          <IconButton label={`Edit ${goal.name}`} onClick={() => onEdit(goal)}>
            ✎
          </IconButton>
          <IconButton label={`Delete ${goal.name}`} onClick={() => onDelete(goal)}>
            🗑
          </IconButton>
        </div>
      </div>

      <div>
        <span className="goal-amount">
          <Money cents={goal.savedCents} />
        </span>{' '}
        <span className="muted">
          of <Money cents={goal.targetCents} />
        </span>
      </div>

      <ProgressBar percent={goal.percent} tone={goal.completed ? 'good' : 'blue'} label={`${goal.name}: ${Math.round(goal.percent)}%`} />

      <div className="goal-meta">
        <span>{Math.round(goal.percent)}%</span>
        {!goal.completed && (
          <span>
            <Money cents={goal.remainingCents} /> to go
          </span>
        )}
        {goal.monthlyNeededCents !== null && (
          <span>
            Save <Money cents={goal.monthlyNeededCents} /> / month
          </span>
        )}
        {goal.onTrack !== null && <span className={goal.onTrack ? 'positive' : 'negative'}>{goal.onTrack ? 'On track' : 'Behind'}</span>}
      </div>

      <div className="row wrap">
        {goal.completed ? (
          <Button size="sm" onClick={() => onArchive(goal)}>
            Archive
          </Button>
        ) : (
          <Button size="sm" variant="primary" onClick={() => onContribute(goal)}>
            Add money
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => setShowHistory((v) => !v)} aria-expanded={showHistory}>
          History ({goal.contributions.length})
        </Button>
      </div>

      {showHistory && (
        <ul className="list">
          {goal.contributions.length === 0 && <li className="muted">No money added yet.</li>}
          {goal.contributions.map((c) => (
            <li key={c.id} className="list-row">
              <div className="list-main">
                <span>{c.note || (c.amountCents > 0 ? 'Deposit' : 'Withdrawal')}</span>
                <span className="list-sub">{formatDate(c.date)}</span>
              </div>
              <Money cents={c.amountCents} type={c.amountCents > 0 ? 'income' : 'expense'} />
              <IconButton label="Delete contribution" onClick={() => onDeleteContribution(goal, c)}>
                ×
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
