// The API works with whole cents (1250). People type and read money ("12.50").

const formatters = new Map();

// One Intl formatter per currency (creating them is slow, so we keep them).
function formatterFor(currency, compact) {
  const key = `${currency}-${compact}`;
  if (!formatters.has(key)) {
    formatters.set(
      key,
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        ...(compact ? { notation: 'compact', maximumFractionDigits: 1 } : {}),
      }),
    );
  }
  return formatters.get(key);
}

// 1250 -> "$12.50"; with compact: 123456789 -> "$1.2M"
export function formatCents(cents, currency = 'USD', { compact = false, signed = false } = {}) {
  const text = formatterFor(currency, compact).format(Math.abs(cents) / 100);
  if (cents < 0) return `-${text}`;
  if (signed && cents > 0) return `+${text}`;
  return text;
}

// 1250 -> "12.50" (the value we put in an amount input when editing)
export function centsToInput(cents) {
  return (cents / 100).toFixed(2);
}

/**
 * "12.5" -> 1250. Returns null if the text is not a valid positive amount.
 * We read the digits as text instead of doing Number(text) * 100,
 * because 1.005 * 100 = 100.49999999999999 in JavaScript.
 */
export function parseAmountToCents(text) {
  const trimmed = String(text).trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, fraction = ''] = trimmed.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return cents > 0 ? cents : null;
}

// Percentage text: 12.345 -> "12%", with a sign if asked.
export function formatPercent(value, { signed = false } = {}) {
  const rounded = Math.round(value);
  return `${signed && rounded > 0 ? '+' : ''}${rounded}%`;
}
