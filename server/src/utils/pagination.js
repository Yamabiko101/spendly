import { PAGINATION } from '../config/constants.js';

/**
 * Reads ?page=2&limit=20 from the query string.
 * page starts at 1. skip = how many items to jump over.
 */
export function parsePagination(query) {
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const requested = Number.parseInt(query.limit, 10) || PAGINATION.defaultLimit;
  const limit = Math.min(Math.max(requested, 1), PAGINATION.maxLimit);
  return { page, limit, skip: (page - 1) * limit };
}

export function pageInfo({ page, limit }, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  };
}
