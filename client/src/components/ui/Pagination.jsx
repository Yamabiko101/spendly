import { Button } from './Button.jsx';

// "Showing 21–40 of 132"  ‹ Previous  Next ›
export function Pagination({ page, totalPages, total, limit, onPageChange }) {
  if (total === 0) return null;
  const first = (page - 1) * limit + 1;
  const last = Math.min(page * limit, total);

  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="muted">
        Showing {first}–{last} of {total}
      </span>
      <div className="pagination-buttons">
        <Button size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          ‹ Previous
        </Button>
        <span className="muted">
          Page {page} of {totalPages}
        </span>
        <Button size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next ›
        </Button>
      </div>
    </nav>
  );
}
