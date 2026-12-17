import { Link, useNavigate, useOutletContext } from 'react-router';
import { insightsApi } from '../api/endpoints.js';
import { CalendarHeatmap } from '../components/charts/CalendarHeatmap.jsx';
import { DonutChart } from '../components/charts/DonutChart.jsx';
import { TrendChart } from '../components/charts/TrendChart.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { EmptyState, ErrorMessage, Skeleton } from '../components/ui/Feedback.jsx';
import { Money } from '../components/ui/Money.jsx';
import { MonthPicker } from '../components/ui/MonthPicker.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  BiggestList,
  BreakdownList,
  BudgetSummary,
  GoalsSummary,
  InsightList,
  UpcomingList,
} from '../features/dashboard/DashboardWidgets.jsx';
import { useApi } from '../hooks/useApi.js';
import { useMonthParam } from '../hooks/useMonthParam.js';
import { formatMonth } from '../utils/dates.js';
import { formatPercent } from '../utils/money.js';

// "+12% vs last month" (for expenses, going up is bad).
function comparison(current, previous) {
  if (!previous) return 'No data for last month';
  const change = ((current - previous) / previous) * 100;
  return `${formatPercent(change, { signed: true })} vs last month`;
}

function greeting(name) {
  const hour = new Date().getHours();
  const part = hour < 12 ? 'Good morning' : hour < 19 ? 'Good afternoon' : 'Good evening';
  return `${part}, ${name.split(' ')[0]}`;
}

export function DashboardPage() {
  const { user } = useAuth();
  const { dataVersion, openQuickAdd } = useOutletContext();
  const navigate = useNavigate();
  const [month, setMonth] = useMonthParam();
  const { data, error, loading, reload } = useApi(() => insightsApi.dashboard(month), [month, dataVersion]);
  const { data: daily } = useApi(() => insightsApi.daily(month), [month, dataVersion]);

  const header = (
    <PageHeader title={greeting(user.name)} subtitle={`Your money in ${formatMonth(month)}`} actions={<MonthPicker month={month} onChange={setMonth} />} />
  );

  if (error) {
    return (
      <>
        {header}
        <ErrorMessage error={error} onRetry={reload} />
      </>
    );
  }
  if (loading && !data) {
    return (
      <>
        {header}
        <div className="grid grid-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="stat glass">
              <Skeleton lines={2} />
            </div>
          ))}
        </div>
      </>
    );
  }

  const { overview, trend, breakdown, budgets, upcoming, goals, biggest, insights } = data;
  const isEmpty = overview.incomeCents === 0 && overview.expenseCents === 0;

  return (
    <>
      {header}

      <div className="grid grid-4">
        <StatCard label="Spent" value={<Money cents={overview.expenseCents} />} detail={comparison(overview.expenseCents, overview.previousExpenseCents)} />
        <StatCard label="Earned" value={<Money cents={overview.incomeCents} />} detail={comparison(overview.incomeCents, overview.previousIncomeCents)} />
        <StatCard
          label="Saved"
          value={<Money cents={overview.netCents} />}
          tone={overview.netCents < 0 ? 'over' : overview.savingsRate >= 20 ? 'good' : undefined}
          detail={overview.incomeCents > 0 ? `${formatPercent(overview.savingsRate)} of income` : 'No income yet'}
        />
        <StatCard
          label="Per day"
          value={<Money cents={overview.dailyAverageCents} />}
          detail={`${overview.progress.daysElapsed} of ${overview.progress.daysInMonth} days`}
        />
      </div>

      {isEmpty && (
        <Card style={{ marginTop: 14 }}>
          <EmptyState icon="✨" title="Nothing here yet" action={<Button variant="primary" onClick={openQuickAdd}>Add a transaction</Button>}>
            Add your first expense or income for {formatMonth(month)}.
          </EmptyState>
        </Card>
      )}

      <div className="grid grid-main-side" style={{ marginTop: 14 }}>
        <div className="stack">
          <Card title="Last 6 months">
            <TrendChart data={trend} selectedMonth={month} onSelect={setMonth} />
          </Card>

          <Card title="Where it went" action={<Link to={`/transactions?type=expense${month ? `&month=${month}` : ''}`}>See all</Link>}>
            {breakdown.length === 0 ? (
              <p className="muted">No expenses this month.</p>
            ) : (
              <div className="breakdown">
                <DonutChart
                  items={breakdown.map((row) => ({ key: row.category.id, label: row.category.name, valueCents: row.totalCents, color: row.category.color }))}
                  totalLabel="Spent"
                />
                <BreakdownList items={breakdown} />
              </div>
            )}
          </Card>

          <div className="grid grid-2">
            <Card title="Spending calendar">
              <CalendarHeatmap month={month} days={daily?.items ?? []} onSelectDay={() => navigate(`/transactions?month=${month}`)} />
            </Card>
            <Card title="Biggest expenses">
              <BiggestList items={biggest} />
            </Card>
          </div>
        </div>

        <div className="stack">
          <Card title="Insights">
            <InsightList insights={insights} />
          </Card>
          <Card title="Budgets" action={<Link to="/budgets">Manage</Link>}>
            <BudgetSummary budgets={budgets} />
          </Card>
          <Card title="Coming up" action={<Link to="/recurring">Recurring</Link>}>
            <UpcomingList items={upcoming} />
          </Card>
          <Card title="Goals" action={<Link to="/goals">All goals</Link>}>
            <GoalsSummary goals={goals} />
          </Card>
        </div>
      </div>
    </>
  );
}
