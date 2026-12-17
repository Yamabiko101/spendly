import { DEFAULT_CATEGORIES } from '../config/constants.js';
import { Budget } from '../models/Budget.js';
import { Category } from '../models/Category.js';
import { RecurringRule } from '../models/RecurringRule.js';
import { Transaction } from '../models/Transaction.js';
import { HttpError } from '../utils/HttpError.js';

export function createDefaultCategories(userId) {
  return Category.insertMany(DEFAULT_CATEGORIES.map((category) => ({ ...category, user: userId })));
}

export async function listCategories(userId, { includeArchived = false } = {}) {
  const filter = { user: userId };
  if (!includeArchived) filter.archived = false;
  return Category.find(filter).sort({ kind: 1, name: 1 });
}

// Finds a category of this user, or throws 404. Every service uses it to check ownership.
export async function getOwnCategory(userId, categoryId) {
  const category = await Category.findOne({ _id: categoryId, user: userId });
  if (!category) throw HttpError.notFound('Category');
  return category;
}

/**
 * Like getOwnCategory, but also checks the kind:
 * an expense cannot use the "Salary" category.
 */
export async function getCategoryForType(userId, categoryId, type) {
  const category = await getOwnCategory(userId, categoryId);
  if (category.kind !== type) {
    throw HttpError.badRequest(`Category "${category.name}" is for ${category.kind}, not ${type}`);
  }
  return category;
}

export async function createCategory(userId, values) {
  try {
    return await Category.create({ ...values, user: userId });
  } catch (err) {
    if (err.code === 11000) {
      throw HttpError.conflict(`You already have a ${values.kind} category called "${values.name}"`);
    }
    throw err;
  }
}

export async function updateCategory(userId, categoryId, changes) {
  const category = await getOwnCategory(userId, categoryId);
  Object.assign(category, changes);
  try {
    await category.save();
  } catch (err) {
    if (err.code === 11000) {
      throw HttpError.conflict(`You already have a category called "${changes.name}"`);
    }
    throw err;
  }
  return category;
}

/**
 * A category that is used cannot be deleted (the history would break).
 * The user can archive it instead.
 */
export async function deleteCategory(userId, categoryId) {
  const category = await getOwnCategory(userId, categoryId);

  const [transactions, rules] = await Promise.all([
    Transaction.countDocuments({ user: userId, category: category._id }),
    RecurringRule.countDocuments({ user: userId, category: category._id }),
  ]);
  if (transactions > 0 || rules > 0) {
    throw HttpError.conflict(
      `"${category.name}" is used by ${transactions} transactions and ${rules} recurring rules. Archive it instead.`,
    );
  }

  await Budget.deleteMany({ user: userId, category: category._id });
  await category.deleteOne();
}
