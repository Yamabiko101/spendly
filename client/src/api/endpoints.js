import { api, request } from './client.js';

// One function per API endpoint, grouped by feature.
// Components call these; they never build URLs themselves.

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateMe: (data) => api.patch('/auth/me', data),
  changePassword: (data) => api.post('/auth/change-password', data),
};

export const categoriesApi = {
  list: (includeArchived = false) => api.get('/categories', { includeArchived: includeArchived || undefined }),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.patch(`/categories/${id}`, data),
  remove: (id) => api.delete(`/categories/${id}`),
};

export const transactionsApi = {
  list: (filters, options) => api.get('/transactions', filters, options),
  get: (id) => api.get(`/transactions/${id}`),
  create: (data) => api.post('/transactions', data),
  update: (id, data) => api.put(`/transactions/${id}`, data),
  remove: (id) => api.delete(`/transactions/${id}`),
  bulkDelete: (ids) => api.post('/transactions/bulk-delete', { ids }),
  tags: () => api.get('/transactions/tags'),
  suggestions: (q, options) => api.get('/transactions/suggestions', { q }, options),
  exportCsv: (filters) => request('/transactions/export.csv', { query: filters, raw: true }),
  importCsv: (csv, dryRun) => api.post('/transactions/import', { csv, dryRun }),
};

export const budgetsApi = {
  list: (month) => api.get('/budgets', { month }),
  suggestions: (month) => api.get('/budgets/suggestions', { month }),
  create: (data) => api.post('/budgets', data),
  update: (id, data) => api.patch(`/budgets/${id}`, data),
  remove: (id) => api.delete(`/budgets/${id}`),
};

export const recurringApi = {
  list: () => api.get('/recurring'),
  upcoming: (days) => api.get('/recurring/upcoming', { days }),
  create: (data) => api.post('/recurring', data),
  update: (id, data) => api.patch(`/recurring/${id}`, data),
  setActive: (id, active) => api.patch(`/recurring/${id}/active`, { active }),
  remove: (id) => api.delete(`/recurring/${id}`),
  runNow: () => api.post('/recurring/run'),
};

export const goalsApi = {
  list: (includeArchived = false) => api.get('/goals', { includeArchived: includeArchived || undefined }),
  create: (data) => api.post('/goals', data),
  update: (id, data) => api.patch(`/goals/${id}`, data),
  remove: (id) => api.delete(`/goals/${id}`),
  contribute: (id, data) => api.post(`/goals/${id}/contributions`, data),
  removeContribution: (id, contributionId) => api.delete(`/goals/${id}/contributions/${contributionId}`),
};

export const groupsApi = {
  list: () => api.get('/groups'),
  get: (id) => api.get(`/groups/${id}`),
  create: (data) => api.post('/groups', data),
  update: (id, data) => api.patch(`/groups/${id}`, data),
  remove: (id) => api.delete(`/groups/${id}`),
  addMember: (id, name) => api.post(`/groups/${id}/members`, { name }),
  removeMember: (id, memberId) => api.delete(`/groups/${id}/members/${memberId}`),
  addExpense: (id, data) => api.post(`/groups/${id}/expenses`, data),
  removeExpense: (id, expenseId) => api.delete(`/groups/${id}/expenses/${expenseId}`),
  settle: (id, data) => api.post(`/groups/${id}/settle`, data),
};

export const insightsApi = {
  dashboard: (month) => api.get('/insights/dashboard', { month }),
  trend: (month, months) => api.get('/insights/trend', { month, months }),
  categories: (month) => api.get('/insights/categories', { month }),
  daily: (month) => api.get('/insights/daily', { month }),
};
