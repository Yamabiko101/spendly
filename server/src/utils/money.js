// Money is always a whole number of cents (1250 = 12.50).
// Decimals in JavaScript are not exact (0.1 + 0.2 = 0.30000000000000004), integers are.

export function sumCents(values) {
  return values.reduce((sum, value) => sum + value, 0);
}

// 1250 -> "12.50" (used in CSV files)
export function centsToDecimalString(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/**
 * "12.5" -> 1250, "1,234.56" -> 123456. Returns null if the text is not a positive amount.
 * We read the digits as text instead of doing Number(text) * 100,
 * because 1.005 * 100 = 100.49999999999999 in JavaScript.
 */
export function decimalStringToCents(text) {
  const cleaned = String(text).trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ''] = cleaned.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return cents > 0 ? cents : null;
}

// Percentage with one decimal; 0 when the total is 0 (avoid dividing by zero).
export function percentOf(part, total) {
  if (total === 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}
