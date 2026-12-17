import { IconButton } from '../../components/ui/Button.jsx';
import { CategoryBadge } from '../../components/ui/CategoryBadge.jsx';
import { Money } from '../../components/ui/Money.jsx';
import { formatDate } from '../../utils/dates.js';

/**
 * Table of transactions with a checkbox per row (for bulk delete).
 * selected: Set of ids.
 */
export function TransactionTable({ items, selected, onToggle, onToggleAll, onEdit, onDelete, onTagClick }) {
  const allSelected = items.length > 0 && items.every((t) => selected.has(t.id));

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th style={{ width: 28 }}>
              <input type="checkbox" aria-label="Select all on this page" checked={allSelected} onChange={() => onToggleAll(!allSelected)} />
            </th>
            <th>Date</th>
            <th>Title</th>
            <th>Category</th>
            <th className="num">Amount</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {items.map((t) => (
            <tr key={t.id} className={selected.has(t.id) ? 'selected' : ''}>
              <td>
                <input type="checkbox" aria-label={`Select ${t.title}`} checked={selected.has(t.id)} onChange={() => onToggle(t.id)} />
              </td>
              <td className="nowrap muted">{formatDate(t.date)}</td>
              <td>
                <div className="cell-title">
                  <span>
                    {t.title} {t.source === 'recurring' && <span className="chip" title="Created by a recurring rule">↻</span>}
                    {t.source === 'import' && <span className="chip">CSV</span>}
                  </span>
                  {(t.note || t.tags.length > 0) && (
                    <small>
                      {t.tags.map((tag) => (
                        <button key={tag} type="button" className="chip" onClick={() => onTagClick(tag)}>
                          #{tag}
                        </button>
                      ))}{' '}
                      {t.note}
                    </small>
                  )}
                </div>
              </td>
              <td>
                <CategoryBadge category={t.category} />
              </td>
              <td className="num">
                <Money cents={t.amountCents} type={t.type} />
              </td>
              <td>
                <div className="row-actions">
                  <IconButton label={`Edit ${t.title}`} onClick={() => onEdit(t)}>
                    ✎
                  </IconButton>
                  <IconButton label={`Delete ${t.title}`} onClick={() => onDelete(t)}>
                    🗑
                  </IconButton>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
