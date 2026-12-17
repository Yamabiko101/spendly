import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ErrorMessage } from '../src/components/ui/Feedback.jsx';
import { Pagination } from '../src/components/ui/Pagination.jsx';
import { ProgressBar } from '../src/components/ui/ProgressBar.jsx';
import { Segmented } from '../src/components/ui/Segmented.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { TransactionTable } from '../src/features/transactions/TransactionTable.jsx';

describe('Pagination', () => {
  it('shows the range and disables buttons at the edges', async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={1} totalPages={3} total={55} limit={25} onPageChange={onPageChange} />);

    expect(screen.getByText('Showing 1–25 of 55')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Previous/ })).toBeDisabled();
    await userEvent.setup().click(screen.getByRole('button', { name: /Next/ }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('last page shows the real last item', () => {
    render(<Pagination page={3} totalPages={3} total={55} limit={25} onPageChange={vi.fn()} />);
    expect(screen.getByText('Showing 51–55 of 55')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Next/ })).toBeDisabled();
  });
});

describe('ProgressBar', () => {
  it('never draws more than 100% but reports the real value', () => {
    render(<ProgressBar percent={130} tone="over" label="Food" />);
    const bar = screen.getByRole('progressbar', { name: 'Food' });
    expect(bar).toHaveAttribute('aria-valuenow', '130');
    expect(bar.firstChild).toHaveStyle({ width: '100%' });
  });
});

describe('Segmented', () => {
  it('marks the selected option', async () => {
    const onChange = vi.fn();
    render(<Segmented label="Type" value="a" onChange={onChange} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />);
    expect(screen.getByRole('radio', { name: 'A' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.setup().click(screen.getByRole('radio', { name: 'B' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });
});

describe('ErrorMessage', () => {
  it('explains a network error in plain words', () => {
    render(<ErrorMessage error={new TypeError('Failed to fetch')} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach the server. Is it running?');
  });
});

describe('TransactionTable', () => {
  const items = [
    { id: 'a', type: 'income', title: 'Salary', amountCents: 300000, category: { name: 'Salary', color: 'green', icon: '💼' }, date: '2026-11-01T00:00:00.000Z', tags: [], note: '', source: 'recurring' },
    { id: 'b', type: 'expense', title: 'Coffee', amountCents: 450, category: { name: 'Food', color: 'green', icon: '🍎' }, date: '2026-11-02T00:00:00.000Z', tags: ['coffee'], note: 'with Ana', source: 'manual' },
  ];

  function renderTable(props = {}) {
    const handlers = { onToggle: vi.fn(), onToggleAll: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn(), onTagClick: vi.fn() };
    render(
      <AuthProvider>
        <TransactionTable items={items} selected={new Set()} {...handlers} {...props} />
      </AuthProvider>,
    );
    return handlers;
  }

  it('shows income with + and expenses with -', () => {
    renderTable();
    expect(screen.getByText('+$3,000.00')).toBeInTheDocument();
    expect(screen.getByText('-$4.50')).toBeInTheDocument();
  });

  it('edit, delete, select and tag buttons send the right transaction', async () => {
    const handlers = renderTable();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Edit Coffee' }));
    await user.click(screen.getByRole('button', { name: 'Delete Coffee' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Coffee' }));
    await user.click(screen.getByRole('button', { name: '#coffee' }));

    expect(handlers.onEdit).toHaveBeenCalledWith(items[1]);
    expect(handlers.onDelete).toHaveBeenCalledWith(items[1]);
    expect(handlers.onToggle).toHaveBeenCalledWith('b');
    expect(handlers.onTagClick).toHaveBeenCalledWith('coffee');
  });
});
