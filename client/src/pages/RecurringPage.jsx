import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { recurringApi } from '../api/endpoints.js';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { CategoryIcon } from '../components/ui/CategoryBadge.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState, ErrorMessage, Spinner } from '../components/ui/Feedback.jsx';
import { Money } from '../components/ui/Money.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { RecurringModal } from '../features/recurring/RecurringModal.jsx';
import { useApi } from '../hooks/useApi.js';
import { useCategories } from '../hooks/useCategories.js';
import { formatDate, relativeDay } from '../utils/dates.js';

// "every month", "every 2 weeks"
function describe(rule) {
  const unit = { weekly: 'week', monthly: 'month', yearly: 'year' }[rule.frequency];
  return rule.interval === 1 ? `Every ${unit}` : `Every ${rule.interval} ${unit}s`;
}

export function RecurringPage() {
  const { dataVersion, bumpData } = useOutletContext();
  const toast = useToast();
  const { items: categories } = useCategories();
  const { data, error, loading, reload } = useApi(() => recurringApi.list(), [dataVersion]);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [running, setRunning] = useState(false);

  async function toggleActive(rule) {
    try {
      await recurringApi.setActive(rule.id, !rule.active);
      toast.success(rule.active ? `${rule.title} paused` : `${rule.title} resumed`);
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function runNow() {
    setRunning(true);
    try {
      const result = await recurringApi.runNow();
      toast.info(result.created > 0 ? `${result.created} transactions created` : 'Everything is up to date');
      bumpData();
    } finally {
      setRunning(false);
    }
  }

  if (loading && !data) return <Spinner />;
  const items = data?.items ?? [];
  const active = items.filter((r) => r.active);
  const paused = items.filter((r) => !r.active);

  const renderRow = (rule) => (
    <li key={rule.id} className="list-row" style={{ opacity: rule.active ? 1 : 0.55 }}>
      <CategoryIcon category={rule.category} />
      <div className="list-main">
        <span>{rule.title}</span>
        <span className="list-sub">
          {describe(rule)} · {rule.active ? `next ${relativeDay(rule.upcoming[0] ?? rule.nextRunDate.slice(0, 10))}` : 'paused'}
          {rule.endDate && ` · ends ${formatDate(rule.endDate, { withYear: true })}`}
        </span>
      </div>
      <div style={{ textAlign: 'right' }}>
        <Money cents={rule.amountCents} type={rule.type} />
        {rule.frequency !== 'monthly' && (
          <div className="list-sub">
            ≈ <Money cents={rule.monthlyCents} /> / month
          </div>
        )}
      </div>
      <div className="row" style={{ gap: 2 }}>
        <Button size="sm" variant="ghost" onClick={() => toggleActive(rule)}>
          {rule.active ? 'Pause' : 'Resume'}
        </Button>
        <IconButton label={`Edit ${rule.title}`} onClick={() => setModal({ rule })}>
          ✎
        </IconButton>
        <IconButton label={`Delete ${rule.title}`} onClick={() => setDeleting(rule)}>
          🗑
        </IconButton>
      </div>
    </li>
  );

  return (
    <>
      <PageHeader
        title="Recurring"
        subtitle="Subscriptions, rent, salary: Spendly adds them for you when they are due."
        actions={
          <>
            <Button loading={running} onClick={runNow}>
              Run now
            </Button>
            <Button variant="primary" onClick={() => setModal({})}>
              + New
            </Button>
          </>
        }
      />
      <ErrorMessage error={error} onRetry={reload} />

      {data && (
        <div className="grid grid-3" style={{ marginBottom: 14 }}>
          <StatCard label="Fixed costs per month" value={<Money cents={data.totals.monthlyExpenseCents} />} detail={`${active.filter((r) => r.type === 'expense').length} active payments`} />
          <StatCard label="Fixed income per month" value={<Money cents={data.totals.monthlyIncomeCents} />} />
          <StatCard
            label="Per year"
            value={<Money cents={data.totals.monthlyExpenseCents * 12} />}
            detail="What your subscriptions and bills cost in a year"
          />
        </div>
      )}

      <Card title={`Active (${active.length})`}>
        {active.length === 0 ? (
          <EmptyState icon="↻" title="No recurring payments" action={<Button variant="primary" onClick={() => setModal({})}>Add one</Button>}>
            Add your rent, subscriptions or salary once and stop typing them every month.
          </EmptyState>
        ) : (
          <ul className="list">{active.map(renderRow)}</ul>
        )}
      </Card>

      {paused.length > 0 && (
        <Card title={`Paused (${paused.length})`} style={{ marginTop: 14 }}>
          <ul className="list">{paused.map(renderRow)}</ul>
        </Card>
      )}

      {modal && (
        <RecurringModal
          rule={modal.rule ?? null}
          categories={categories}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            toast.success('Recurring saved');
            bumpData();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.title}"?`}
          message="No new payments will be created. The ones already created stay in your transactions."
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await recurringApi.remove(deleting.id);
            toast.success('Recurring deleted');
            reload();
          }}
        />
      )}
    </>
  );
}
