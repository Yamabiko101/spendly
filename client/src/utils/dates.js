// The server stores each date as midnight UTC ("2026-11-05T00:00:00.000Z").
// We always read and show it in UTC, so the day never moves because of the user's time zone.

function pad(number) {
  return String(number).padStart(2, '0');
}

// This month in the user's time zone: "2026-11"
export function currentMonth(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
}

// Today in the user's time zone: "2026-11-23"
export function todayInput(now = new Date()) {
  return `${currentMonth(now)}-${pad(now.getDate())}`;
}

// "2026-11-05T00:00:00.000Z" -> "2026-11-05"
export function isoToDateInput(isoString) {
  return isoString ? isoString.slice(0, 10) : '';
}

// addMonths("2026-01", -1) -> "2025-12"
export function addMonths(month, count) {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + count, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

function utcFormatter(options) {
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' });
}

const shortDate = utcFormatter({ month: 'short', day: 'numeric' });
const longDate = utcFormatter({ month: 'short', day: 'numeric', year: 'numeric' });
const longMonth = utcFormatter({ month: 'long', year: 'numeric' });
const shortMonth = utcFormatter({ month: 'short' });
const weekday = utcFormatter({ weekday: 'short' });

// Accepts "2026-11-05" or "2026-11-05T00:00:00.000Z".
function toDate(value) {
  return new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
}

// "Nov 5, 2026" (or "Nov 5" when it is this year)
export function formatDate(value, { withYear } = {}) {
  const date = toDate(value);
  const sameYear = date.getUTCFullYear() === new Date().getFullYear();
  return (withYear ?? !sameYear) ? longDate.format(date) : shortDate.format(date);
}

// "2026-11" -> "November 2026"
export function formatMonth(month) {
  return longMonth.format(toDate(`${month}-01`));
}

// "2026-11" -> "Nov"
export function formatMonthShort(month) {
  return shortMonth.format(toDate(`${month}-01`));
}

export function formatWeekday(value) {
  return weekday.format(toDate(value));
}

// Days from today to a "YYYY-MM-DD" date: 0 = today, 1 = tomorrow.
export function daysFromToday(day, now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((toDate(day).getTime() - today) / 86400000);
}

export function relativeDay(day, now = new Date()) {
  const diff = daysFromToday(day, now);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1 && diff < 7) return `In ${diff} days`;
  return formatDate(day);
}
