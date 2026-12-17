import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { budgetsApi } from '../api/endpoints.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState, ErrorMessage, Spinner } from '../components/ui/Feedback.jsx';
import { Money } from '../components/ui/Money.jsx';
import { MonthPicker } from '../components/ui/MonthPicker.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { BudgetCard } from '../features/budgets/BudgetCard.jsx';
import { BudgetModal } from '../features/budgets/BudgetModal.jsx';
import { useApi } from '../hooks/useApi.js';
import { useCategories } from '../hooks/useCategories.js';
import { useMonthParam } from '../hooks/useMonthParam.js';
import { centsToInput } from '../utils/money.js';

export function BudgetsPage() {
  const { dataVersion } = useOutletContext();
  const toast = useToast();
  const [month, setMonth] = useMonthParam();
  const { expense } = useCategories();
  const { data, error, loading, reload } = useApi(() => budgetsApi.list(month), [month, dataVersion]);
  const { data: suggestions } = useApi(() => budgetsApi.suggestions(month), [month]);

  const [modal, setModal] = useState(null); // { budget } or { initial }
  const [deleting, setDeleting] = useState(null);

  if (loading && !data) return <Spinner />;

  const items = data?.items ?? [];
  const withBudget = new Set(items.map((b) => b.category.id));
  const available = expense.filter((c) => !withBudget.has(c.id));
  const openSuggestions = (suggestions?.items ?? []).filter((s) => !withBudget.has(s.category.id));
  const dayMarker = data ? (data.progress.daysElapsed / data.progress.daysInMonth) * 100 : undefined;

  return (
    <>
      <PageHeader
        title="Budgets"
        subtitle="Monthly limits per category. The line on each bar is today."
        actions={
          <>
            <MonthPicker month={month} onChange={setMonth} />
            <Button variant="primary" disabled={available.length === 0} onClick={() => setModal({})}>
              + New budget
            </Button>
          </>
        }
      />

      <ErrorMessage error={error} onRetry={reload} />

      {data && items.length > 0 && (
        <Card style={{ marginBottom: 14 }}>
          <div className="row-between wrap">
            <div>
              <span className="muted">Total budgeted spending</span>
              <div className="hero-number" style={{ fontSize: 40 }}>
                <Money cents={data.totals.spentCents} />
              </div>
              <span className="muted">
                of <Money cents={data.totals.limitCents} /> ({Math.round(data.totals.percentUsed)}%)
              </span>
            </div>
            <div style={{ flex: 1, minWidth: 200, maxWidth: 420 }}>
              <ProgressBar
                percent={data.totals.percentUsed}
                tone={data.totals.percentUsed > 100 ? 'over' : data.totals.percentUsed > 85 ? 'warning' : 'ok'}
                marker={dayMarker}
                label="All budgets"
              />
            </div>
          </div>
        </Card>
      )}

      {data && items.length === 0 && (
        <Card>
          <EmptyState icon="◔" title="No budgets yet" action={<Button variant="primary" onClick={() => setModal({})}>Create a budget</Button>}>
            Set a monthly limit for a category and Spendly warns you before you pass it.
          </EmptyState>
        </Card>
      )}

      <div className="grid grid-3">
        {items.map((budget) => (
          <BudgetCard key={budget.id} budget={budget} dayMarker={dayMarker} onEdit={(b) => setModal({ budget: b })} onDelete={setDeleting} />
        ))}
      </div>

      {openSuggestions.length > 0 && (
        <Card title="Smart suggestions" style={{ marginTop: 14 }}>
          <p className="muted" style={{ marginBottom: 10 }}>
            Based on what you spent in the last 3 months.
          </p>
          <ul className="list">
            {openSuggestions.map((s) => (
              <li key={s.category.id} className="list-row">
                <span>{s.category.icon}</span>
                <div className="list-main">
                  <span>{s.category.name}</span>
                  <span className="list-sub">
                    You usually spend <Money cents={s.averageCents} /> per month
                  </span>
                </div>
                <Button size="sm" onClick={() => setModal({ initial: { category: s.category.id, limit: centsToInput(s.suggestedCents) } })}>
                  Use <Money cents={s.suggestedCents} />
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {modal && (
        <BudgetModal
          budget={modal.budget ?? null}
          initial={modal.initial}
          available={available}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            toast.success('Budget saved');
            reload();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete budget?"
          message={`The ${deleting.category.name} budget will be deleted. Your transactions stay.`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await budgetsApi.remove(deleting.id);
            toast.success('Budget deleted');
            reload();
          }}
        />
      )}
    </>
  );
}
