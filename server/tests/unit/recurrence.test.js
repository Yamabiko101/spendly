import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dueDates, nextOccurrence, upcomingDates } from '../../src/utils/recurrence.js';

const d = (text) => new Date(`${text}T00:00:00Z`);
const days = (dates) => dates.map((date) => date.toISOString().slice(0, 10));

describe('nextOccurrence', () => {
  it('weekly adds 7 days (or 7 * interval)', () => {
    assert.equal(days([nextOccurrence(d('2026-12-28'), 'weekly')])[0], '2027-01-04');
    assert.equal(days([nextOccurrence(d('2026-11-01'), 'weekly', 2)])[0], '2026-11-15');
  });

  it('monthly keeps the anchor day even after a short month', () => {
    const jan31 = d('2026-01-31');
    const feb = nextOccurrence(jan31, 'monthly', 1, 31);
    const mar = nextOccurrence(feb, 'monthly', 1, 31);
    assert.deepEqual(days([feb, mar]), ['2026-02-28', '2026-03-31']);
  });

  it('monthly with interval 3 (quarterly)', () => {
    assert.equal(days([nextOccurrence(d('2026-11-15'), 'monthly', 3)])[0], '2027-02-15');
  });

  it('yearly on 29 Feb goes to 28 Feb in normal years', () => {
    assert.equal(days([nextOccurrence(d('2028-02-29'), 'yearly', 1, 29)])[0], '2029-02-28');
  });

  it('throws on an unknown frequency', () => {
    assert.throws(() => nextOccurrence(d('2026-11-01'), 'daily'), /Unknown frequency/);
  });
});

describe('dueDates', () => {
  const rule = {
    frequency: 'monthly',
    interval: 1,
    startDate: d('2026-08-31'),
    nextRunDate: d('2026-08-31'),
    endDate: null,
  };

  it('returns every date until today and the next one', () => {
    const { dates, nextRunDate } = dueDates(rule, d('2026-11-30'));
    assert.deepEqual(days(dates), ['2026-08-31', '2026-09-30', '2026-10-31', '2026-11-30']);
    assert.equal(days([nextRunDate])[0], '2026-12-31');
  });

  it('includes a date equal to "until"', () => {
    const { dates } = dueDates({ ...rule, nextRunDate: d('2026-11-30') }, d('2026-11-30'));
    assert.equal(dates.length, 1);
  });

  it('stops at endDate', () => {
    const { dates } = dueDates({ ...rule, endDate: d('2026-10-15') }, d('2026-12-31'));
    assert.deepEqual(days(dates), ['2026-08-31', '2026-09-30']);
  });

  it('never returns more than max dates', () => {
    const weekly = { ...rule, frequency: 'weekly', nextRunDate: d('2020-01-01'), startDate: d('2020-01-01') };
    assert.equal(dueDates(weekly, d('2026-11-30'), 10).dates.length, 10);
  });
});

describe('upcomingDates', () => {
  it('returns the next N dates', () => {
    const rule = { frequency: 'weekly', interval: 1, startDate: d('2026-11-02'), nextRunDate: d('2026-11-23') };
    assert.deepEqual(days(upcomingDates(rule, 3)), ['2026-11-23', '2026-11-30', '2026-12-07']);
  });
});
