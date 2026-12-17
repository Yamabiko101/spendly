// Values used in many places. Change them here, not in each file.

export const TRANSACTION_TYPES = ['expense', 'income'];

export const TRANSACTION_SOURCES = ['manual', 'recurring', 'import', 'group'];

export const FREQUENCIES = ['weekly', 'monthly', 'yearly'];

export const SPLIT_TYPES = ['equal', 'exact', 'percent'];

// Currencies a user can choose. We only change how money is SHOWN; we never convert.
export const CURRENCIES = ['USD', 'EUR', 'MXN', 'PEN', 'COP', 'ARS', 'CLP', 'GBP'];

export const CATEGORY_COLORS = [
  'green',
  'teal',
  'blue',
  'indigo',
  'purple',
  'pink',
  'red',
  'orange',
  'gray',
];

// Categories every new user gets.
export const DEFAULT_CATEGORIES = [
  { name: 'Food', kind: 'expense', color: 'green', icon: '🍎' },
  { name: 'Transport', kind: 'expense', color: 'teal', icon: '🚌' },
  { name: 'Home', kind: 'expense', color: 'purple', icon: '🏠' },
  { name: 'Fun', kind: 'expense', color: 'pink', icon: '🎬' },
  { name: 'Health', kind: 'expense', color: 'red', icon: '💊' },
  { name: 'Shopping', kind: 'expense', color: 'indigo', icon: '🛍️' },
  { name: 'Subscriptions', kind: 'expense', color: 'blue', icon: '🔁' },
  { name: 'Other', kind: 'expense', color: 'gray', icon: '📦' },
  { name: 'Salary', kind: 'income', color: 'green', icon: '💼' },
  { name: 'Freelance', kind: 'income', color: 'teal', icon: '💻' },
  { name: 'Gifts', kind: 'income', color: 'orange', icon: '🎁' },
];

export const PAGINATION = {
  defaultLimit: 20,
  maxLimit: 100,
};

// Insights: a category is "unusual" if it is this much above its recent average...
export const ANOMALY_RATIO = 1.3;
// ...and the difference is at least this many cents ($20), so tiny categories do not count.
export const ANOMALY_MIN_DIFF_CENTS = 2000;

export const MAX_IMPORT_ROWS = 1000;
