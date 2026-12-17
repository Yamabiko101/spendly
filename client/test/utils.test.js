import { describe, expect, it } from 'vitest';
import { addMonths, currentMonth, daysFromToday, formatDate, formatMonth, isoToDateInput, relativeDay, todayInput } from '../src/utils/dates.js';
import { centsToInput, formatCents, formatPercent, parseAmountToCents } from '../src/utils/money.js';

describe('money', () => {
  it.each([
    ['12', 1200],
    ['12.5', 1250],
    ['12.50', 1250],
    ['0.10', 10],
    ['1,234.56', 123456],
    [' 7.99 ', 799],
  ])('parseAmountToCents("%s") = %i', (text, cents) => {
    expect(parseAmountToCents(text)).toBe(cents);
  });

  it.each(['', 'abc', '-5', '0', '0.00', '12.345', '1e3'])('parseAmountToCents("%s") = null', (text) => {
    expect(parseAmountToCents(text)).toBeNull();
  });

  it('formats cents in a currency, with signs', () => {
    expect(formatCents(1250)).toBe('$12.50');
    expect(formatCents(-1250)).toBe('-$12.50');
    expect(formatCents(1250, 'USD', { signed: true })).toBe('+$12.50');
    expect(formatCents(123456, 'EUR')).toBe('€1,234.56');
    expect(formatCents(250000000, 'USD', { compact: true })).toBe('$2.5M');
    expect(centsToInput(5)).toBe('0.05');
  });

  it('formats percents', () => {
    expect(formatPercent(12.4)).toBe('12%');
    expect(formatPercent(12.6, { signed: true })).toBe('+13%');
    expect(formatPercent(-3, { signed: true })).toBe('-3%');
  });
});

describe('dates', () => {
  it('current month and today come from the local date', () => {
    const date = new Date(2026, 0, 5);
    expect(currentMonth(date)).toBe('2026-01');
    expect(todayInput(date)).toBe('2026-01-05');
  });

  it('shows the same day the server stored, whatever the time zone', () => {
    expect(isoToDateInput('2026-11-01T00:00:00.000Z')).toBe('2026-11-01');
    expect(formatDate('2026-11-01T00:00:00.000Z', { withYear: true })).toBe('Nov 1, 2026');
    expect(formatMonth('2026-11')).toBe('November 2026');
  });

  it('adds months across years', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-12', 1)).toBe('2027-01');
  });

  it('relative days', () => {
    const now = new Date(2026, 10, 23);
    expect(daysFromToday('2026-11-25', now)).toBe(2);
    expect(relativeDay('2026-11-23', now)).toBe('Today');
    expect(relativeDay('2026-11-24', now)).toBe('Tomorrow');
    expect(relativeDay('2026-11-26', now)).toBe('In 3 days');
  });
});
