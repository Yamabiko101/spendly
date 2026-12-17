import { useState } from 'react';
import { categoriesApi } from '../api/endpoints.js';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { CategoryIcon } from '../components/ui/CategoryBadge.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { ErrorMessage, Spinner } from '../components/ui/Feedback.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CategoryModal } from '../features/categories/CategoryModal.jsx';
import { useCategories } from '../hooks/useCategories.js';

export function CategoriesPage() {
  const toast = useToast();
  const { items, error, loading, reload } = useCategories({ includeArchived: true });
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);

  async function toggleArchived(category) {
    try {
      await categoriesApi.update(category.id, { archived: !category.archived });
      toast.success(category.archived ? `${category.name} restored` : `${category.name} archived`);
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading && items.length === 0) return <Spinner />;

  const section = (kind, title) => (
    <Card
      title={title}
      action={
        <Button size="sm" onClick={() => setModal({ defaultKind: kind })}>
          + Add
        </Button>
      }
    >
      <ul className="list">
        {items
          .filter((c) => c.kind === kind)
          .map((category) => (
            <li key={category.id} className="list-row" style={{ opacity: category.archived ? 0.5 : 1 }}>
              <CategoryIcon category={category} />
              <div className="list-main">
                <span>{category.name}</span>
                {category.archived && <span className="list-sub">Archived: hidden in forms</span>}
              </div>
              <Button size="sm" variant="ghost" onClick={() => toggleArchived(category)}>
                {category.archived ? 'Restore' : 'Archive'}
              </Button>
              <IconButton label={`Edit ${category.name}`} onClick={() => setModal({ category })}>
                ✎
              </IconButton>
              <IconButton label={`Delete ${category.name}`} onClick={() => setDeleting(category)}>
                🗑
              </IconButton>
            </li>
          ))}
      </ul>
    </Card>
  );

  return (
    <>
      <PageHeader title="Categories" subtitle="Group your money the way you think about it." />
      <ErrorMessage error={error} onRetry={reload} />
      <div className="grid grid-2">
        {section('expense', 'Expenses')}
        {section('income', 'Income')}
      </div>

      {modal && (
        <CategoryModal
          category={modal.category ?? null}
          defaultKind={modal.defaultKind}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            toast.success('Category saved');
            reload();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.name}"?`}
          message="You can only delete a category that has no transactions. Otherwise, archive it."
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await categoriesApi.remove(deleting.id);
              toast.success('Category deleted');
              reload();
            } catch (err) {
              toast.error(err.message);
            }
          }}
        />
      )}
    </>
  );
}
