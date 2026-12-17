// Date helpers. Every date in the database is midnight UTC of a day ("2026-11-05T00:00:00Z"),
// and every "month" is a string like "2026-11". Working in UTC means the server's time zone
// never changes which day an expense belongs to.

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export function isValidMonth(month) {
  return typeof month === 'string' && MONTH_PATTERN.test(month);
}

// "2026-02-30" has the right shape but is not a real day, so we also check the calendar.
export function isValidDay(day) {
  if (typeof day !== 'string' || !DAY_PATTERN.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return date.toISOString().slice(0, 10) === day;
}

// "2026-11-05" -> Date at midnight UTC
export function parseDay(day) {
  return new Date(`${day}T00:00:00Z`);
}

// Date -> "2026-11-05"
export function toDay(date) {
  return date.toISOString().slice(0, 10);
}

// Date -> "2026-11"
export function toMonth(date) {
  return date.toISOString().slice(0, 7);
}

// Today at midnight UTC.
export function startOfToday(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function currentMonth(now = new Date()) {
  return toMonth(now);
}

export function daysInMonth(year, monthIndex) {
  // Day 0 of the next month is the last day of this month.
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/**
 * The date range of a month: { start, end }.
 * start = first day 00:00 UTC (included), end = first day of the NEXT month (NOT included).
 * Using "next month" as the end means we never miss the last day of the month.
 */
export function monthRange(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return {
    start: new Date(Date.UTC(year, monthNumber - 1, 1)),
    end: new Date(Date.UTC(year, monthNumber, 1)),
  };
}

// addMonths("2026-01", -2) -> "2025-11"
export function addMonths(month, count) {
  const [year, monthNumber] = month.split('-').map(Number);
  return toMonth(new Date(Date.UTC(year, monthNumber - 1 + count, 1)));
}

// lastMonths("2026-11", 3) -> ["2026-09", "2026-10", "2026-11"] (oldest first)
export function lastMonths(month, count) {
  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    months.push(addMonths(month, -i));
  }
  return months;
}

/**
 * How far we are inside a month: { daysInMonth, daysElapsed }.
 * For a past month daysElapsed = all days; for a future month 0.
 */
export function monthProgress(month, now = new Date()) {
  const [year, monthNumber] = month.split('-').map(Number);
  const total = daysInMonth(year, monthNumber - 1);
  const thisMonth = currentMonth(now);

  if (month < thisMonth) return { daysInMonth: total, daysElapsed: total };
  if (month > thisMonth) return { daysInMonth: total, daysElapsed: 0 };
  return { daysInMonth: total, daysElapsed: now.getUTCDate() };
}

// Whole months from "from" to "to" (dates), at least 0. Used for savings goals.
export function monthsBetween(from, to) {
  const months =
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
  return Math.max(months, 0);
}
