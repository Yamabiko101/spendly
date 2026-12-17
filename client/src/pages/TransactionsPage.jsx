import { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router';
import { transactionsApi } from '../api/endpoints.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState, ErrorMessage, Skeleton } from '../components/ui/Feedback.jsx';
import { Money } from '../components/ui/Money.jsx';
import { MonthPicker } from '../components/ui/MonthPicker.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ImportCsvModal } from '../features/transactions/ImportCsvModal.jsx';
import { TransactionFilters } from '../features/transactions/TransactionFilters.jsx';
import { TransactionModal } from '../features/transactions/TransactionModal.jsx';
import { TransactionTable } from '../features/transactions/TransactionTable.jsx';
import { useApi } from '../hooks/useApi.js';
import { useCategories } from '../hooks/useCategories.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useMonthParam } from '../hooks/useMonthParam.js';
import { downloadText } from '../utils/download.js';

const PAGE_SIZE = 25;
const FILTER_KEYS = ['q', 'type', 'category', 'tag', 'sort'];

/**
 * The full list: month, filters, search, pagination, bulk delete, CSV import/export.
 * Filters live in the URL (?type=expense&q=coffee&page=2) so the back button works.
 */
export function TransactionsPage() {
  const { dataVersion, bumpData } = useOutletContext();
  const toast = useToast();
  const [month, setMonth] = useMonthParam();
  const [params, setParams] = useSearchParams();
  const { items: categories } = useCategories({ includeArchived: true });
  const { data: tagData } = useApi(() => transactionsApi.tags(), [dataVersion]);

  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) ?? '']));
  filters.sort ||= '-date';
  const page = Number(params.get('page')) || 1;
  const search = useDebounce(filters.q, 300);

  const query = {
    month,
    q: search,
    type: filters.type,
    category: filters.category,
    tag: filters.tag,
    sort: filters.sort,
    page,
    limit: PAGE_SIZE,
  };
  const { data, error, loading, reload } = useApi(() => transactionsApi.list(query), [JSON.stringify(query), dataVersion]);

  const [selected, setSelected] = useState(new Set());
  const [editing, setEditing] = useState(null); // null = closed, {} = new, transaction = edit
  const [deleting, setDeleting] = useState(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [importing, setImporting] = useState(false);

  // A new page or new filters: forget the old selection.
  useEffect(() => setSelected(new Set()), [data]);

  function updateParams(changes) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      if (!('page' in changes)) next.delete('page'); // new filters start at page 1
      return next;
    });
  }

  function toggle(id) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll(checked) {
    setSelected(checked ? new Set(data.items.map((t) => t.id)) : new Set());
  }

  async function handleExport() {
    try {
      const csv = await transactionsApi.exportCsv({ month, q: search, type: filters.type, category: filters.category, tag: filters.tag });
      downloadText(csv, `spendly-${month}.csv`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  const hasFilters = FILTER_KEYS.some((key) => key !== 'sort' && filters[key]);

  return (
    <>
      <PageHeader
        title="Transactions"
        subtitle="Every expense and income, searchable."
        actions={
          <>
            <MonthPicker month={month} onChange={setMonth} />
            <Button onClick={() => setImporting(true)}>Import</Button>
            <Button onClick={handleExport}>Export CSV</Button>
            <Button variant="primary" onClick={() => setEditing({})}>
              + Add
            </Button>
          </>
        }
      />

      <Card>
        <TransactionFilters filters={filters} onChange={updateParams} categories={categories} tags={tagData?.items ?? []} />

        {data && (
          <div className="totals-bar">
            <div>
              <span className="muted">Income</span>
              <strong>
                <Money cents={data.totals.incomeCents} type="income" />
              </strong>
            </div>
            <div>
              <span className="muted">Expenses</span>
              <strong>
                <Money cents={data.totals.expenseCents} />
              </strong>
            </div>
            <div>
              <span className="muted">Net</span>
              <strong className={data.totals.netCents < 0 ? 'negative' : ''}>
                <Money cents={data.totals.netCents} />
              </strong>
            </div>
          </div>
        )}

        {selected.size > 0 && (
          <div className="bulk-bar glass">
            <span>{selected.size} selected</span>
            <Button size="sm" variant="danger" onClick={() => setBulkDeleting(true)}>
              Delete selected
            </Button>
            <button type="button" className="link-button" onClick={() => setSelected(new Set())}>
              Clear
            </button>
          </div>
        )}

        <ErrorMessage error={error} onRetry={reload} />
        {loading && !data && <Skeleton lines={8} height={28} />}

        {data && data.items.length === 0 && (
          <EmptyState
            icon={hasFilters ? '🔍' : '🧾'}
            title={hasFilters ? 'Nothing matches these filters' : 'No transactions this month'}
            action={
              hasFilters ? (
                <Button onClick={() => updateParams({ q: '', type: '', category: '', tag: '' })}>Clear filters</Button>
              ) : (
                <Button variant="primary" onClick={() => setEditing({})}>
                  Add your first one
                </Button>
              )
            }
          >
            {hasFilters ? 'Try another search or remove a filter.' : 'Press N anywhere to add a transaction quickly.'}
          </EmptyState>
        )}

        {data && data.items.length > 0 && (
          <>
            <TransactionTable
              items={data.items}
              selected={selected}
              onToggle={toggle}
              onToggleAll={toggleAll}
              onEdit={setEditing}
              onDelete={setDeleting}
              onTagClick={(tag) => updateParams({ tag })}
            />
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              limit={data.limit}
              onPageChange={(next) => updateParams({ page: String(next) })}
            />
          </>
        )}
      </Card>

      {editing && (
        <TransactionModal
          transaction={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            bumpData();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete transaction?"
          message={`"${deleting.title}" will be deleted. This cannot be undone.`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await transactionsApi.remove(deleting.id);
            toast.success('Transaction deleted');
            bumpData();
          }}
        />
      )}

      {bulkDeleting && (
        <ConfirmDialog
          title={`Delete ${selected.size} transactions?`}
          message="This cannot be undone."
          onClose={() => setBulkDeleting(false)}
          onConfirm={async () => {
            const { deleted } = await transactionsApi.bulkDelete([...selected]);
            toast.success(`${deleted} transactions deleted`);
            bumpData();
          }}
        />
      )}

      {importing && (
        <ImportCsvModal
          onClose={() => setImporting(false)}
          onImported={(result) => {
            setImporting(false);
            toast.success(`${result.imported} transactions imported`);
            bumpData();
          }}
        />
      )}
    </>
  );
}
