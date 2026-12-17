import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/client.js';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { TransactionForm, validateTransaction } from '../src/features/transactions/TransactionForm.jsx';
import { CATEGORIES } from './helpers.jsx';

function renderForm(props) {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue(undefined);
  render(
    <AuthProvider>
      <TransactionForm categories={CATEGORIES} onSubmit={onSubmit} {...props} />
      <button type="submit" form="transaction-form">
        Save
      </button>
    </AuthProvider>,
  );
  return { onSubmit, user: userEvent.setup() };
}

describe('validateTransaction', () => {
  it('lists every problem', () => {
    const errors = validateTransaction({ title: ' ', amount: '0', category: '', date: '' });
    expect(Object.keys(errors).sort()).toEqual(['amount', 'category', 'date', 'title']);
  });
});

describe('TransactionForm', () => {
  it('sends cents, the category id and clean tags', async () => {
    const { onSubmit, user } = renderForm({});

    await user.type(screen.getByLabelText('Title'), 'Cinema');
    await user.type(screen.getByLabelText('Amount'), '12.5');
    await user.selectOptions(screen.getByLabelText('Category'), 'fun');
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-11-05' } });
    await user.type(screen.getByLabelText('Tags'), 'weekend,  friends ,');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith({
      type: 'expense',
      title: 'Cinema',
      amountCents: 1250,
      category: 'fun',
      date: '2026-11-05',
      tags: ['weekend', 'friends'],
      note: '',
    });
  });

  it('shows errors and does not submit an invalid form', async () => {
    const { onSubmit, user } = renderForm({});
    await user.type(screen.getByLabelText('Amount'), 'abc');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Title is required')).toBeInTheDocument();
    expect(screen.getByText('Enter an amount greater than 0, like 12.50')).toBeInTheDocument();
  });

  it('switching to income shows only income categories', async () => {
    const { user } = renderForm({});
    await user.click(screen.getByRole('radio', { name: 'Income' }));

    const options = screen.getAllByRole('option').map((o) => o.textContent);
    expect(options).toEqual(['💼 Salary']);
  });

  it('hides archived categories for new transactions', () => {
    renderForm({});
    expect(screen.queryByRole('option', { name: /Old stuff/ })).not.toBeInTheDocument();
  });

  it('starts with the values of the transaction when editing', () => {
    renderForm({
      transaction: {
        id: '1',
        type: 'expense',
        title: 'Rent',
        amountCents: 95000,
        category: { id: 'old' },
        date: '2026-11-02T00:00:00.000Z',
        tags: ['home', 'monthly'],
        note: 'November',
      },
    });

    expect(screen.getByLabelText('Title')).toHaveValue('Rent');
    expect(screen.getByLabelText('Amount')).toHaveValue('950.00');
    expect(screen.getByLabelText('Date')).toHaveValue('2026-11-02');
    expect(screen.getByLabelText('Tags')).toHaveValue('home, monthly');
    // An archived category is still shown when the transaction already uses it.
    expect(screen.getByLabelText('Category')).toHaveValue('old');
  });

  it('shows the server error', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(400, 'Validation failed', ['date must be a date like 2026-11-05']));
    const { user } = renderForm({ onSubmit });

    await user.type(screen.getByLabelText('Title'), 'Lunch');
    await user.type(screen.getByLabelText('Amount'), '9');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('date must be a date like 2026-11-05');
  });
});
