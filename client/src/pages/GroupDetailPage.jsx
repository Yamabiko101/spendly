import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { groupsApi } from '../api/endpoints.js';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState, ErrorMessage, Spinner } from '../components/ui/Feedback.jsx';
import { Money } from '../components/ui/Money.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { GroupExpenseModal } from '../features/groups/GroupExpenseModal.jsx';
import { useApi } from '../hooks/useApi.js';
import { formatDate } from '../utils/dates.js';

const SPLIT_LABEL = { equal: 'split equally', exact: 'exact amounts', percent: 'by percent' };

export function GroupDetailPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, error, loading, setData, reload } = useApi(() => groupsApi.get(groupId), [groupId]);
  const [adding, setAdding] = useState(false);
  const [newMember, setNewMember] = useState('');
  const [deletingGroup, setDeletingGroup] = useState(false);

  // Every group endpoint answers with the full, updated group: just replace it.
  async function act(promise, message) {
    try {
      setData(await promise);
      if (message) toast.success(message);
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading && !data) return <Spinner />;
  if (error) {
    return (
      <>
        <PageHeader title="Group" actions={<Link to="/groups">← All groups</Link>} />
        <ErrorMessage error={error} onRetry={reload} />
      </>
    );
  }

  const { group, expenses, balances, settleUp, totals } = data;
  const nameOf = new Map(group.members.map((m) => [m.id, m.name]));
  const you = balances.find((b) => b.member === group.members[0].id);
  const money = (cents) => <Money cents={cents} currency={group.currency} />;

  return (
    <>
      <PageHeader
        title={`${group.icon} ${group.name}`}
        subtitle={<Link to="/groups">← All groups</Link>}
        actions={
          <>
            <Button variant="danger" onClick={() => setDeletingGroup(true)}>
              Delete group
            </Button>
            <Button variant="primary" onClick={() => setAdding(true)}>
              + Add expense
            </Button>
          </>
        }
      />

      <div className="grid grid-3" style={{ marginBottom: 14 }}>
        <StatCard label="Group spending" value={money(totals.spentCents)} detail={`${totals.expenseCount} expenses`} />
        <StatCard
          label={you.balanceCents >= 0 ? 'You are owed' : 'You owe'}
          value={money(Math.abs(you.balanceCents))}
          tone={you.balanceCents > 0 ? 'good' : you.balanceCents < 0 ? 'over' : undefined}
        />
        <StatCard label="Payments to settle" value={settleUp.length} detail={settleUp.length === 0 ? 'All settled up ✓' : 'The fewest possible'} />
      </div>

      <div className="grid grid-main-side">
        <Card title="Expenses">
          {expenses.length === 0 ? (
            <EmptyState icon="🧾" title="No expenses yet" action={<Button variant="primary" onClick={() => setAdding(true)}>Add the first one</Button>} />
          ) : (
            <ul className="list">
              {expenses.map((expense) => (
                <li key={expense.id} className="list-row">
                  <span aria-hidden="true">{expense.isSettlement ? '🤝' : '🧾'}</span>
                  <div className="list-main">
                    <span>{expense.title}</span>
                    <span className="list-sub">
                      {formatDate(expense.date)}
                      {!expense.isSettlement && ` · ${nameOf.get(expense.paidBy)} paid · ${SPLIT_LABEL[expense.splitType]} (${expense.shares.length})`}
                    </span>
                  </div>
                  {money(expense.amountCents)}
                  <IconButton label={`Delete ${expense.title}`} onClick={() => act(groupsApi.removeExpense(group.id, expense.id), 'Expense deleted')}>
                    ×
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="stack">
          <Card title="Settle up">
            {settleUp.length === 0 ? (
              <p className="muted">Everyone is even. 🎉</p>
            ) : (
              <ul className="list">
                {settleUp.map((p) => (
                  <li key={`${p.from}-${p.to}`} className="settle-row">
                    <div className="list-main">
                      <span>
                        <b>{p.fromName}</b> <span className="arrow">→</span> <b>{p.toName}</b>
                      </span>
                      <span className="list-sub">{money(p.amountCents)}</span>
                    </div>
                    <Button size="sm" onClick={() => act(groupsApi.settle(group.id, { from: p.from, to: p.to, amountCents: p.amountCents }), 'Payment recorded')}>
                      Mark paid
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Balances">
            {balances.map((b) => (
              <div key={b.member} className="balance-row">
                <span>{b.name}</span>
                <span className={b.balanceCents > 0 ? 'positive' : b.balanceCents < 0 ? 'negative' : 'muted'}>
                  {b.balanceCents > 0 ? 'gets back ' : b.balanceCents < 0 ? 'owes ' : 'even'}
                  {b.balanceCents !== 0 && money(Math.abs(b.balanceCents))}
                </span>
              </div>
            ))}
          </Card>

          <Card title="Members">
            <div className="members" style={{ marginBottom: 12 }}>
              {group.members.map((m) => (
                <span key={m.id} className="chip">
                  {m.name}
                  {!m.isOwner && (
                    <button type="button" className="link-button danger" aria-label={`Remove ${m.name}`} onClick={() => act(groupsApi.removeMember(group.id, m.id), `${m.name} removed`)}>
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
            <form
              className="row"
              onSubmit={(event) => {
                event.preventDefault();
                if (!newMember.trim()) return;
                act(groupsApi.addMember(group.id, newMember.trim()), `${newMember.trim()} added`).then(() => setNewMember(''));
              }}
            >
              <input aria-label="New member name" value={newMember} onChange={(e) => setNewMember(e.target.value)} placeholder="Add a person" />
              <Button type="submit" size="sm">
                Add
              </Button>
            </form>
          </Card>
        </div>
      </div>

      {adding && (
        <GroupExpenseModal
          group={group}
          onClose={() => setAdding(false)}
          onSaved={(updated) => {
            setAdding(false);
            setData(updated);
            toast.success('Expense added');
          }}
        />
      )}

      {deletingGroup && (
        <ConfirmDialog
          title={`Delete "${group.name}"?`}
          message="The group and all its expenses will be deleted. This cannot be undone."
          onClose={() => setDeletingGroup(false)}
          onConfirm={async () => {
            await groupsApi.remove(group.id);
            toast.success('Group deleted');
            navigate('/groups');
          }}
        />
      )}
    </>
  );
}
