import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { authRoutes } from './authRoutes.js';
import { budgetRoutes } from './budgetRoutes.js';
import { categoryRoutes } from './categoryRoutes.js';
import { goalRoutes } from './goalRoutes.js';
import { groupRoutes } from './groupRoutes.js';
import { insightRoutes } from './insightRoutes.js';
import { recurringRoutes } from './recurringRoutes.js';
import { transactionRoutes } from './transactionRoutes.js';

/**
 * Every API route, under /api (see app.js).
 * Public:    /health, /auth/register, /auth/login
 * Protected: everything else (requireAuth puts the user in req.user).
 */
export function apiRoutes(options = {}) {
  const api = Router();

  api.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', time: new Date().toISOString() });
  });

  api.use('/auth', authRoutes(options));

  api.use('/categories', requireAuth, categoryRoutes);
  api.use('/transactions', requireAuth, transactionRoutes);
  api.use('/budgets', requireAuth, budgetRoutes);
  api.use('/recurring', requireAuth, recurringRoutes);
  api.use('/goals', requireAuth, goalRoutes);
  api.use('/groups', requireAuth, groupRoutes);
  api.use('/insights', requireAuth, insightRoutes);

  return api;
}
