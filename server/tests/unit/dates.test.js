import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addMonths,
  isValidDay,
  isValidMonth,
  lastMonths,
  monthProgress,
  monthRange,
  monthsBetween,
} from '../../src/utils/dates.js';

describe('isValidMonth / isValidDay', () => {
  it('accepts good values', () => {
    assert.equal(isValidMonth('2026-11'), true);
    assert.equal(isValidDay('2026-02-28'), true);
    assert.equal(isValidDay('2028-02-29'), true); // leap year
  });

  it('rejects bad values', () => {
    for (const month of ['2026-13', '2026-1', '11-2026', undefined, 202611]) {
      assert.equal(isValidMonth(month), false, String(month));
    }
    for (const day of ['2026-02-30', '2026-02-29', '2026-11-5', '05/11/2026', '']) {
      assert.equal(isValidDay(day), false, day);
    }
  });
});

describe('monthRange', () => {
  it('ends at the first day of the next month (not included)', () => {
    const { start, end } = monthRange('2026-11');
    assert.equal(start.toISOString(), '2026-11-01T00:00:00.000Z');
    assert.equal(end.toISOString(), '2026-12-01T00:00:00.000Z');
  });

  it('handles December', () => {
    assert.equal(monthRange('2026-12').end.toISOString(), '2027-01-01T00:00:00.000Z');
  });
});

describe('addMonths / lastMonths', () => {
  it('moves across years', () => {
    assert.equal(addMonths('2026-01', -2), '2025-11');
    assert.equal(addMonths('2026-11', 3), '2027-02');
  });

  it('lists months oldest first', () => {
    assert.deepEqual(lastMonths('2026-02', 3), ['2025-12', '2026-01', '2026-02']);
  });
});

describe('monthProgress', () => {
  const now = new Date('2026-11-10T15:00:00Z');

  it('current month: days elapsed = today', () => {
    assert.deepEqual(monthProgress('2026-11', now), { daysInMonth: 30, daysElapsed: 10 });
  });

  it('past month is complete, future month has 0', () => {
    assert.deepEqual(monthProgress('2026-02', now), { daysInMonth: 28, daysElapsed: 28 });
    assert.deepEqual(monthProgress('2026-12', now), { daysInMonth: 31, daysElapsed: 0 });
  });
});

describe('monthsBetween', () => {
  it('counts whole months and never goes below 0', () => {
    assert.equal(monthsBetween(new Date('2026-11-01'), new Date('2027-03-01')), 4);
    assert.equal(monthsBetween(new Date('2026-11-01'), new Date('2026-10-01')), 0);
  });
});
