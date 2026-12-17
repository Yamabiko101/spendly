import mongoose from 'mongoose';
import { isValidDay, isValidMonth, parseDay } from './dates.js';
import { normalizeSpaces } from './text.js';

/**
 * A tiny validation library. Real projects often use zod or joi; the idea is the same.
 *
 * A "rule" is a function: (value) => { value } when OK, or { error: 'message' }.
 * The rule can also CHANGE the value (trim a string, turn "2026-11-05" into a Date).
 * `undefined` means "the client did not send this field".
 *
 *   const schema = { title: rules.string({ max: 100 }), amountCents: rules.cents() };
 *   const { values, errors } = validateObject(schema, req.body);
 */

const ok = (value) => ({ value });
const fail = (error) => ({ error });

// Wraps a rule so that a missing value is OK (and stays missing).
function optionalRule(rule) {
  return (value) => (value === undefined || value === null || value === '' ? ok(undefined) : rule(value));
}

function makeRule(check, { required = true } = {}) {
  return required
    ? (value) => (value === undefined || value === null ? fail('is required') : check(value))
    : optionalRule(check);
}

export const rules = {
  string({ min = 1, max = 200, required = true, multiline = false } = {}) {
    return makeRule((value) => {
      if (typeof value !== 'string') return fail('must be text');
      const text = multiline ? value.trim() : normalizeSpaces(value);
      if (text.length < min) return fail(min === 1 ? 'is required' : `must be at least ${min} characters`);
      if (text.length > max) return fail(`must be ${max} characters or less`);
      return ok(text);
    }, { required });
  },

  email({ required = true } = {}) {
    return makeRule((value) => {
      if (typeof value !== 'string') return fail('must be text');
      const email = value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('must be a valid email');
      return ok(email);
    }, { required });
  },

  // Money in whole cents, greater than 0.
  cents({ required = true, max = 100_000_000_00 } = {}) {
    return makeRule((value) => {
      if (!Number.isInteger(value) || value <= 0) return fail('must be a whole number of cents greater than 0');
      if (value > max) return fail('is too large');
      return ok(value);
    }, { required });
  },

  integer({ min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER, required = true } = {}) {
    return makeRule((value) => {
      if (!Number.isInteger(value)) return fail('must be a whole number');
      if (value < min || value > max) return fail(`must be between ${min} and ${max}`);
      return ok(value);
    }, { required });
  },

  number({ min = -Infinity, max = Infinity, required = true } = {}) {
    return makeRule((value) => {
      if (typeof value !== 'number' || Number.isNaN(value)) return fail('must be a number');
      if (value < min || value > max) return fail(`must be between ${min} and ${max}`);
      return ok(value);
    }, { required });
  },

  oneOf(values, { required = true } = {}) {
    return makeRule(
      (value) => (values.includes(value) ? ok(value) : fail(`must be one of: ${values.join(', ')}`)),
      { required },
    );
  },

  // "2026-11-05" -> Date (midnight UTC)
  day({ required = true } = {}) {
    return makeRule(
      (value) => (isValidDay(value) ? ok(parseDay(value)) : fail('must be a date like 2026-11-05')),
      { required },
    );
  },

  month({ required = true } = {}) {
    return makeRule(
      (value) => (isValidMonth(value) ? ok(value) : fail('must be a month like 2026-11')),
      { required },
    );
  },

  objectId({ required = true } = {}) {
    return makeRule(
      (value) => (mongoose.isValidObjectId(value) ? ok(String(value)) : fail('must be a valid id')),
      { required },
    );
  },

  boolean({ required = true } = {}) {
    return makeRule(
      (value) => (typeof value === 'boolean' ? ok(value) : fail('must be true or false')),
      { required },
    );
  },

  // Tags: up to 10 short words, lowercase, no duplicates.
  tags({ required = false } = {}) {
    return makeRule((value) => {
      if (!Array.isArray(value)) return fail('must be a list of words');
      const tags = [...new Set(value.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean))];
      if (tags.length > 10) return fail('can have 10 tags at most');
      if (tags.some((tag) => tag.length > 30 || !/^[\p{L}\p{N}_-]+$/u.test(tag))) {
        return fail('each tag must be one word of 30 characters or less');
      }
      return ok(tags);
    }, { required });
  },

  // A list where every item follows another schema.
  arrayOf(itemSchema, { min = 0, max = 100, required = true } = {}) {
    return makeRule((value) => {
      if (!Array.isArray(value)) return fail('must be a list');
      if (value.length < min) return fail(`must have at least ${min} items`);
      if (value.length > max) return fail(`must have ${max} items or less`);
      const items = [];
      for (let i = 0; i < value.length; i += 1) {
        const { values, errors } = validateObject(itemSchema, value[i]);
        if (errors.length > 0) return fail(`item ${i + 1}: ${errors[0]}`);
        items.push(values);
      }
      return ok(items);
    }, { required });
  },
};

/**
 * Runs every rule of the schema on the object.
 * - Only fields in the schema are kept (a client cannot set "user" or "_id").
 * - partial: true (for PATCH) skips missing fields instead of requiring them.
 * Returns { values, errors } where errors are like "title is required".
 */
export function validateObject(schema, input, { partial = false } = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const values = {};
  const errors = [];

  for (const [field, rule] of Object.entries(schema)) {
    if (partial && source[field] === undefined) continue;
    const result = rule(source[field]);
    if (result.error) {
      errors.push(`${field} ${result.error}`);
    } else if (result.value !== undefined) {
      values[field] = result.value;
    }
  }

  return { values, errors };
}
