import { MAX_IMPORT_ROWS } from '../config/constants.js';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { isValidDay, parseDay, toDay } from '../utils/dates.js';
import { HttpError } from '../utils/HttpError.js';
import { centsToDecimalString, decimalStringToCents } from '../utils/money.js';
import { parseCsv, toCsv } from '../utils/csv.js';
import { buildFilter } from './transactionService.js';

export const CSV_HEADER = ['date', 'type', 'title', 'amount', 'category', 'tags', 'note'];

/**
 * All transactions that match the filters, as CSV text:
 *   date,type,title,amount,category,tags,note
 *   2026-11-05,expense,Lunch,12.50,Food,work;team,
 */
export async function exportCsv(userId, filters) {
  const transactions = await Transaction.find(buildFilter(userId, filters))
    .sort({ date: -1, createdAt: -1 })
    .populate('category', 'name');

  const rows = transactions.map((t) => [
    toDay(t.date),
    t.type,
    t.title,
    centsToDecimalString(t.amountCents),
    t.category?.name ?? '',
    t.tags.join(';'),
    t.note,
  ]);
  return toCsv([CSV_HEADER, ...rows]);
}

/**
 * Reads a CSV with the same columns as the export.
 * - Unknown categories are created (so a file from another app still works).
 * - Bad rows are skipped and reported with their line number; good rows are imported.
 * - dryRun: true only checks the file and returns what WOULD happen.
 */
export async function importCsv(userId, csvText, { dryRun = false } = {}) {
  const rows = parseCsv(csvText);
  if (rows.length < 2) throw HttpError.badRequest('The file has no rows to import');

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const missing = ['date', 'type', 'title', 'amount', 'category'].filter((col) => !header.includes(col));
  if (missing.length > 0) {
    throw HttpError.badRequest(`Missing columns: ${missing.join(', ')}`, [`Expected: ${CSV_HEADER.join(',')}`]);
  }
  if (rows.length - 1 > MAX_IMPORT_ROWS) {
    throw HttpError.badRequest(`You can import ${MAX_IMPORT_ROWS} rows at most`);
  }

  const col = (row, name) => (row[header.indexOf(name)] ?? '').trim();
  const categories = await Category.find({ user: userId });
  const findCategory = (name, kind) =>
    categories.find((c) => c.kind === kind && c.name.toLowerCase() === name.toLowerCase());

  const docs = [];
  const errors = [];
  const newCategories = [];

  rows.slice(1).forEach((row, index) => {
    const line = index + 2; // +1 for the header, +1 because lines start at 1
    const date = col(row, 'date');
    const type = col(row, 'type').toLowerCase();
    const title = col(row, 'title');
    const amountCents = decimalStringToCents(col(row, 'amount'));
    const categoryName = col(row, 'category') || 'Other';

    const problems = [];
    if (!isValidDay(date)) problems.push('date must be YYYY-MM-DD');
    if (type !== 'expense' && type !== 'income') problems.push('type must be expense or income');
    if (!title) problems.push('title is required');
    if (title.length > 100) problems.push('title is too long');
    if (amountCents === null) problems.push('amount must be a positive number like 12.50');
    if (problems.length > 0) {
      errors.push({ line, message: problems.join('; ') });
      return;
    }

    let category = findCategory(categoryName, type);
    if (!category) {
      category = new Category({ user: userId, name: categoryName.slice(0, 40), kind: type });
      categories.push(category);
      newCategories.push(category);
    }

    docs.push({
      user: userId,
      type,
      title,
      amountCents,
      category: category._id,
      date: parseDay(date),
      tags: col(row, 'tags').split(';').map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 10),
      note: col(row, 'note').slice(0, 500),
      source: 'import',
    });
  });

  if (!dryRun && docs.length > 0) {
    if (newCategories.length > 0) await Category.insertMany(newCategories);
    await Transaction.insertMany(docs);
  }

  return {
    dryRun,
    imported: dryRun ? 0 : docs.length,
    valid: docs.length,
    skipped: errors.length,
    errors: errors.slice(0, 50),
    newCategories: newCategories.map((c) => c.name),
  };
}
