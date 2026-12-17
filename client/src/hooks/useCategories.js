import { categoriesApi } from '../api/endpoints.js';
import { useApi } from './useApi.js';

/**
 * The user's categories, split by kind.
 *   const { expense, income, byId, reload } = useCategories();
 */
export function useCategories({ includeArchived = false } = {}) {
  const { data, error, loading, reload } = useApi(() => categoriesApi.list(includeArchived), [includeArchived]);
  const items = data?.items ?? [];

  return {
    items,
    expense: items.filter((c) => c.kind === 'expense'),
    income: items.filter((c) => c.kind === 'income'),
    byId: new Map(items.map((c) => [c.id, c])),
    error,
    loading,
    reload,
  };
}
