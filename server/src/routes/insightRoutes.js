import { Router } from 'express';
import * as insights from '../controllers/insightController.js';
import { validateQuery } from '../middleware/validate.js';
import { monthQuerySchema } from '../validators/schemas.js';

export const insightRoutes = Router();

insightRoutes.use(validateQuery(monthQuerySchema));
insightRoutes.get('/dashboard', insights.dashboard);
insightRoutes.get('/trend', insights.trend);
insightRoutes.get('/categories', insights.categories);
insightRoutes.get('/daily', insights.daily);
