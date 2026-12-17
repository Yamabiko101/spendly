import { Field } from '../../components/ui/Field.jsx';
import { SORT_OPTIONS } from '../../utils/constants.js';

/**
 * Search box + filters. The page owns the values (they live in the URL).
 * filters: { q, type, category, tag, sort, minAmount, maxAmount }
 */
export function TransactionFilters({ filters, onChange, categories, tags }) {
  const set = (field) => (event) => onChange({ [field]: event.target.value });
  const shownCategories = filters.type ? categories.filter((c) => c.kind === filters.type) : categories;

  return (
    <div className="filters">
      <Field label="Search" className="search">
        <input type="search" value={filters.q} onChange={set('q')} placeholder="Title or note…" />
      </Field>
      <Field label="Type">
        <select value={filters.type} onChange={(e) => onChange({ type: e.target.value, category: '' })}>
          <option value="">All</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>
      </Field>
      <Field label="Category">
        <select value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {shownCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Tag">
        <select value={filters.tag} onChange={set('tag')}>
          <option value="">Any tag</option>
          {tags.map((t) => (
            <option key={t.tag} value={t.tag}>
              #{t.tag} ({t.count})
            </option>
          ))}
        </select>
      </Field>
      <Field label="Sort by">
        <select value={filters.sort} onChange={set('sort')}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}
