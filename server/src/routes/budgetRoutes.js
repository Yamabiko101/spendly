import { Router } from 'express';
import * as budgets from '../controllers/budgetController.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { validateId } from '../middleware/validateId.js';
import { budgetSchema, budgetUpdateSchema, monthQuerySchema } from '../validators/schemas.js';

export const budgetRoutes = Router();

budgetRoutes.get('/', validateQuery(monthQuerySchema), budgets.list);
budgetRoutes.get('/suggestions', validateQuery(monthQuerySchema), budgets.suggestions);
budgetRoutes.post('/', validateBody(budgetSchema), budgets.create);
budgetRoutes.patch('/:id', validateId('id'), validateBody(budgetUpdateSchema, { partial: true }), budgets.update);
budgetRoutes.delete('/:id', validateId('id'), budgets.remove);
