import { daysInMonth } from './dates.js';

// Date math for recurring rules ("Rent, every month on day 31").
// All dates are midnight UTC.

/**
 * The next date after `date`.
 * - weekly:  + 7 * interval days
 * - monthly: + interval months, on `anchorDay` (or the last day if the month is shorter:
 *            31 Jan -> 28 Feb -> 31 Mar, NOT 28 Mar)
 * - yearly:  + interval years (29 Feb -> 28 Feb when the year is not a leap year)
 */
export function nextOccurrence(date, frequency, interval = 1, anchorDay = date.getUTCDate()) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();

  if (frequency === 'weekly') {
    return new Date(Date.UTC(year, month, date.getUTCDate() + 7 * interval));
  }

  if (frequency === 'monthly') {
    // Build the target month first (day 1), then put the day inside it.
    const target = new Date(Date.UTC(year, month + interval, 1));
    const lastDay = daysInMonth(target.getUTCFullYear(), target.getUTCMonth());
    return new Date(
      Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(anchorDay, lastDay)),
    );
  }

  if (frequency === 'yearly') {
    const targetYear = year + interval;
    const lastDay = daysInMonth(targetYear, month);
    return new Date(Date.UTC(targetYear, month, Math.min(anchorDay, lastDay)));
  }

  throw new Error(`Unknown frequency: ${frequency}`);
}

/**
 * Every date from `rule.nextRunDate` up to `until` (included), and the date after them.
 * Returns { dates, nextRunDate }. `max` protects us from creating thousands of rows
 * if a rule was paused for years.
 */
export function dueDates(rule, until, max = 60) {
  const dates = [];
  const anchorDay = rule.startDate.getUTCDate();
  let current = rule.nextRunDate;

  while (current <= until && dates.length < max) {
    if (rule.endDate && current > rule.endDate) break;
    dates.push(current);
    current = nextOccurrence(current, rule.frequency, rule.interval, anchorDay);
  }

  return { dates, nextRunDate: current };
}

// The next `count` dates of a rule starting at its nextRunDate (for "upcoming payments").
export function upcomingDates(rule, count) {
  const dates = [];
  const anchorDay = rule.startDate.getUTCDate();
  let current = rule.nextRunDate;
  while (dates.length < count) {
    if (rule.endDate && current > rule.endDate) break;
    dates.push(current);
    current = nextOccurrence(current, rule.frequency, rule.interval, anchorDay);
  }
  return dates;
}
