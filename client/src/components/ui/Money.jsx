import { useAuth } from '../../context/AuthContext.jsx';
import { formatCents } from '../../utils/money.js';

/**
 * Shows cents as money in the user's currency.
 * type="income" adds "+" and green; type="expense" adds "-".
 */
export function Money({ cents, type, compact = false, currency, className = '' }) {
  const auth = useAuth();
  const code = currency ?? auth.currency;
  const signed = type === 'expense' ? -Math.abs(cents) : cents;
  const text = formatCents(signed, code, { compact, signed: type === 'income' });

  const tone = type === 'income' ? 'positive' : '';
  return <span className={`money ${tone} ${className}`}>{text}</span>;
}
