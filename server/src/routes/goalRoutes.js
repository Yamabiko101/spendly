import { Router } from 'express';
import * as goals from '../controllers/goalController.js';
import { validateBody } from '../middleware/validate.js';
import { validateId } from '../middleware/validateId.js';
import { contributionSchema, goalSchema, goalUpdateSchema } from '../validators/schemas.js';

export const goalRoutes = Router();

goalRoutes.get('/', goals.list);
goalRoutes.post('/', validateBody(goalSchema), goals.create);
goalRoutes.get('/:id', validateId('id'), goals.getOne);
goalRoutes.patch('/:id', validateId('id'), validateBody(goalUpdateSchema, { partial: true }), goals.update);
goalRoutes.delete('/:id', validateId('id'), goals.remove);
goalRoutes.post('/:id/contributions', validateId('id'), validateBody(contributionSchema), goals.addContribution);
goalRoutes.delete('/:id/contributions/:contributionId', validateId('id', 'contributionId'), goals.removeContribution);
