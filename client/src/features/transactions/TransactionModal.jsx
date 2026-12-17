import { useState } from 'react';
import { transactionsApi } from '../../api/endpoints.js';
import { Button } from '../../components/ui/Button.jsx';
import { Spinner } from '../../components/ui/Feedback.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useCategories } from '../../hooks/useCategories.js';
import { TransactionForm } from './TransactionForm.jsx';

/**
 * "New transaction" / "Edit transaction" dialog.
 * onSaved(transaction) runs after the server saved it.
 */
export function TransactionModal({ transaction = null, onClose, onSaved }) {
  const { items: categories, loading } = useCategories({ includeArchived: true });
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const isEditing = transaction !== null;

  async function handleSubmit(body) {
    setSaving(true);
    try {
      const saved = isEditing ? await transactionsApi.update(transaction.id, body) : await transactionsApi.create(body);
      toast.success(isEditing ? 'Transaction updated' : `${saved.title} added`);
      onSaved(saved);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isEditing ? 'Edit transaction' : 'New transaction'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="transaction-form" loading={saving}>
            {isEditing ? 'Save changes' : 'Add'}
          </Button>
        </>
      }
    >
      {loading ? <Spinner /> : <TransactionForm transaction={transaction} categories={categories} onSubmit={handleSubmit} />}
    </Modal>
  );
}
