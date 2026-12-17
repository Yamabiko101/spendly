import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseCsv, toCsv } from '../../src/utils/csv.js';
import { centsToDecimalString, decimalStringToCents, percentOf } from '../../src/utils/money.js';
import { pageInfo, parsePagination } from '../../src/utils/pagination.js';
import { escapeRegex } from '../../src/utils/text.js';
import { rules, validateObject } from '../../src/utils/validate.js';

describe('money', () => {
  it('cents <-> decimal text', () => {
    assert.equal(centsToDecimalString(1250), '12.50');
    assert.equal(centsToDecimalString(5), '0.05');
    assert.equal(centsToDecimalString(-1999), '-19.99');
    assert.equal(decimalStringToCents('12.5'), 1250);
    assert.equal(decimalStringToCents('1,234.56'), 123456);
    assert.equal(decimalStringToCents('1.005'), null);
    assert.equal(decimalStringToCents('0'), null);
    assert.equal(decimalStringToCents('abc'), null);
  });

  it('percentOf never divides by 0', () => {
    assert.equal(percentOf(50, 200), 25);
    assert.equal(percentOf(1, 3), 33.3);
    assert.equal(percentOf(10, 0), 0);
  });
});

describe('csv', () => {
  it('quotes commas, quotes and new lines, and reads them back', () => {
    const rows = [['title', 'note'], ['Dinner, drinks', 'He said "hi"'], ['Two\nlines', '']];
    const text = toCsv(rows);
    assert.equal(text.split('\n')[1], '"Dinner, drinks","He said ""hi"""');
    assert.deepEqual(parseCsv(text), rows);
  });

  it('reads Windows line ends and skips empty lines', () => {
    assert.deepEqual(parseCsv('a,b\r\n1,2\r\n\r\n3,4'), [['a', 'b'], ['1', '2'], ['3', '4']]);
  });
});

describe('pagination', () => {
  it('uses defaults and limits', () => {
    assert.deepEqual(parsePagination({}), { page: 1, limit: 20, skip: 0 });
    assert.deepEqual(parsePagination({ page: '3', limit: '10' }), { page: 3, limit: 10, skip: 20 });
    assert.equal(parsePagination({ limit: '5000' }).limit, 100);
    assert.equal(parsePagination({ page: '-4' }).page, 1);
  });

  it('pageInfo rounds up', () => {
    assert.deepEqual(pageInfo({ page: 1, limit: 20 }, 41), { page: 1, limit: 20, total: 41, totalPages: 3 });
    assert.equal(pageInfo({ page: 1, limit: 20 }, 0).totalPages, 1);
  });
});

describe('escapeRegex', () => {
  it('makes special characters literal', () => {
    assert.ok(new RegExp(escapeRegex('c++ (books)')).test('learn c++ (books)'));
  });
});

describe('validateObject', () => {
  const schema = {
    title: rules.string({ max: 10 }),
    amountCents: rules.cents(),
    note: rules.string({ required: false }),
    tags: rules.tags(),
  };

  it('cleans values and drops unknown fields', () => {
    const { values, errors } = validateObject(schema, {
      title: '  Two   words ',
      amountCents: 100,
      tags: ['Work', 'work', ' trip '],
      user: 'hacker',
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(values, { title: 'Two words', amountCents: 100, tags: ['work', 'trip'] });
  });

  it('reports every error', () => {
    const { errors } = validateObject(schema, { title: 'x'.repeat(11), amountCents: 0, tags: 'no' });
    assert.equal(errors.length, 3);
    assert.ok(errors.includes('title must be 10 characters or less'));
  });

  it('partial mode skips missing fields', () => {
    const { values, errors } = validateObject(schema, { amountCents: 5 }, { partial: true });
    assert.deepEqual(errors, []);
    assert.deepEqual(values, { amountCents: 5 });
  });
});
