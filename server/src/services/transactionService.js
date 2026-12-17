import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { monthRange } from '../utils/dates.js';
import { HttpError } from '../utils/HttpError.js';
import { pageInfo } from '../utils/pagination.js';
import { escapeRegex } from '../utils/text.js';
import { getCategoryForType } from './categoryService.js';

// Allowed values of ?sort=. A minus means "biggest/newest first".
const SORTS = {
  date: { date: 1, createdAt: 1 },
  '-date': { date: -1, createdAt: -1 },
  amount: { amountCents: 1, date: -1 },
  '-amount': { amountCents: -1, date: -1 },
  title: { title: 1, date: -1 },
};
export const SORT_KEYS = Object.keys(SORTS);

/**
 * Turns the (already validated) filters into a MongoDB query.
 * Every query starts with { user } so nobody can see other users' data.
 */
export function buildFilter(userId, filters = {}) {
  const query = { user: new mongoose.Types.ObjectId(String(userId)) };

  if (filters.type) query.type = filters.type;
  if (filters.category) query.category = new mongoose.Types.ObjectId(filters.category);
  if (filters.tag) query.tags = filters.tag;

  if (filters.month) {
    const { start, end } = monthRange(filters.month);
    query.date = { $gte: start, $lt: end };
  } else if (filters.from || filters.to) {
    query.date = {};
    if (filters.from) query.date.$gte = filters.from;
    // "to" is a day; we want the WHOLE day, so we use "before the next day".
    if (filters.to) query.date.$lt = new Date(filters.to.getTime() + 24 * 60 * 60 * 1000);
  }

  if (filters.minCents || filters.maxCents) {
    query.amountCents = {};
    if (filters.minCents) query.amountCents.$gte = filters.minCents;
    if (filters.maxCents) query.amountCents.$lte = filters.maxCents;
  }

  if (filters.q) {
    const pattern = new RegExp(escapeRegex(filters.q), 'i');
    query.$or = [{ title: pattern }, { note: pattern }];
  }

  return query;
}

/**
 * One page of transactions + totals of ALL matching transactions (not only this page).
 */
export async function listTransactions(userId, filters, pagination) {
  const query = buildFilter(userId, filters);
  const sort = SORTS[filters.sort] ?? SORTS['-date'];

  const [items, total, sums] = await Promise.all([
    Transaction.find(query)
      .sort(sort)
      .skip(pagination.skip)
      .limit(pagination.limit)
      .populate('category', 'name color icon kind'),
    Transaction.countDocuments(query),
    Transaction.aggregate([
      { $match: query },
      { $group: { _id: '$type', totalCents: { $sum: '$amountCents' } } },
    ]),
  ]);

  const incomeCents = sums.find((row) => row._id === 'income')?.totalCents ?? 0;
  const expenseCents = sums.find((row) => row._id === 'expense')?.totalCents ?? 0;

  return {
    items,
    ...pageInfo(pagination, total),
    totals: { incomeCents, expenseCents, netCents: incomeCents - expenseCents },
  };
}

export async function getOwnTransaction(userId, id) {
  const transaction = await Transaction.findOne({ _id: id, user: userId }).populate(
    'category',
    'name color icon kind',
  );
  if (!transaction) throw HttpError.notFound('Transaction');
  return transaction;
}

export async function createTransaction(userId, values, extra = {}) {
  await getCategoryForType(userId, values.category, values.type);
  const transaction = await Transaction.create({ ...values, ...extra, user: userId });
  return transaction.populate('category', 'name color icon kind');
}

// PUT: replaces every editable field. Missing optional fields go back to their default.
export async function updateTransaction(userId, id, values) {
  const transaction = await getOwnTransaction(userId, id);
  await getCategoryForType(userId, values.category, values.type);

  transaction.set({
    type: values.type,
    title: values.title,
    amountCents: values.amountCents,
    category: values.category,
    date: values.date,
    note: values.note ?? '',
    tags: values.tags ?? [],
  });
  await transaction.save();
  return transaction.populate('category', 'name color icon kind');
}

export async function deleteTransaction(userId, id) {
  const result = await Transaction.deleteOne({ _id: id, user: userId });
  if (result.deletedCount === 0) throw HttpError.notFound('Transaction');
}

// Deletes many at once. Ids of other users are simply not matched.
export async function deleteManyTransactions(userId, ids) {
  const result = await Transaction.deleteMany({ _id: { $in: ids }, user: userId });
  return result.deletedCount;
}

// Every tag the user has used, with how many times (for the tag filter).
export async function listTags(userId) {
  const rows = await Transaction.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(String(userId)) } },
    { $unwind: '$tags' },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
  ]);
  return rows.map((row) => ({ tag: row._id, count: row.count }));
}

/**
 * Title suggestions while typing: the most used titles that start with the text,
 * with the category and amount they had last time ("smart autocomplete").
 */
export async function suggestTitles(userId, prefix) {
  const rows = await Transaction.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(String(userId)),
        title: new RegExp(`^${escapeRegex(prefix)}`, 'i'),
      },
    },
    { $sort: { date: -1 } },
    {
      $group: {
        _id: { $toLower: '$title' },
        title: { $first: '$title' },
        type: { $first: '$type' },
        category: { $first: '$category' },
        amountCents: { $first: '$amountCents' },
        uses: { $sum: 1 },
      },
    },
    { $sort: { uses: -1 } },
    { $limit: 6 },
  ]);
  return rows.map(({ _id, ...row }) => ({ ...row, category: String(row.category) }));
}
