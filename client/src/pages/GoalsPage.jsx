import { useState } from 'react';
import { goalsApi } from '../api/endpoints.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState, ErrorMessage, Spinner } from '../components/ui/Feedback.jsx';
import { Money } from '../components/ui/Money.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { GoalCard } from '../features/goals/GoalCard.jsx';
import { ContributionModal, GoalModal } from '../features/goals/GoalModals.jsx';
import { useApi } from '../hooks/useApi.js';

export function GoalsPage() {
  const toast = useToast();
  const [showArchived, setShowArchived] = useState(false);
  const { data, error, loading, reload, setData } = useApi(() => goalsApi.list(showArchived), [showArchived]);
  const [editing, setEditing] = useState(null);
  const [contributing, setContributing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  // Replace one goal in the list with the version the server sent back.
  function replaceGoal(updated) {
    setData((previous) => ({ ...previous, items: previous.items.map((g) => (g.id === updated.id ? updated : g)) }));
  }

  async function archive(goal) {
    await goalsApi.update(goal.id, { archived: true });
    toast.success(`${goal.name} archived`);
    reload();
  }

  async function deleteContribution(goal, contribution) {
    try {
      replaceGoal(await goalsApi.removeContribution(goal.id, contribution.id));
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading && !data) return <Spinner />;
  const goals = data?.items ?? [];
  const totalSaved = goals.reduce((sum, g) => sum + g.savedCents, 0);
  const totalTarget = goals.reduce((sum, g) => sum + g.targetCents, 0);
  const monthly = goals.reduce((sum, g) => sum + (g.monthlyNeededCents ?? 0), 0);

  return (
    <>
      <PageHeader
        title="Goals"
        subtitle="Save for the things that matter. Spendly tells you how much to put aside each month."
        actions={
          <>
            <label className="checkbox">
              <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Show archived
            </label>
            <Button variant="primary" onClick={() => setEditing({})}>
              + New goal
            </Button>
          </>
        }
      />
      <ErrorMessage error={error} onRetry={reload} />

      {goals.length > 0 && (
        <div className="grid grid-3" style={{ marginBottom: 14 }}>
          <StatCard label="Saved in total" value={<Money cents={totalSaved} />} detail={<>of <Money cents={totalTarget} /></>} />
          <StatCard label="To save per month" value={<Money cents={monthly} />} detail="To reach every goal on time" />
          <StatCard label="Goals" value={goals.length} detail={`${goals.filter((g) => g.completed).length} completed`} />
        </div>
      )}

      {data && goals.length === 0 && (
        <Card>
          <EmptyState icon="🎯" title="No goals yet" action={<Button variant="primary" onClick={() => setEditing({})}>Create a goal</Button>}>
            A trip, a laptop, an emergency fund… set a target and track it.
          </EmptyState>
        </Card>
      )}

      <div className="grid grid-3">
        {goals.map((goal) => (
          <GoalCard
            key={goal.id}
            goal={goal}
            onContribute={setContributing}
            onEdit={setEditing}
            onDelete={setDeleting}
            onArchive={archive}
            onDeleteContribution={deleteContribution}
          />
        ))}
      </div>

      {editing && (
        <GoalModal
          goal={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            toast.success('Goal saved');
            reload();
          }}
        />
      )}

      {contributing && (
        <ContributionModal
          goal={contributing}
          onClose={() => setContributing(null)}
          onSaved={(updated) => {
            setContributing(null);
            replaceGoal(updated);
            toast.success(updated.completed ? `You reached ${updated.name}! 🎉` : 'Saved');
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.name}"?`}
          message="The goal and its history will be deleted. This cannot be undone."
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await goalsApi.remove(deleting.id);
            toast.success('Goal deleted');
            reload();
          }}
        />
      )}
    </>
  );
}
