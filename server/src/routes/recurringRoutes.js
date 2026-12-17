import { Router } from 'express';
import * as recurring from '../controllers/recurringController.js';
import { validateBody } from '../middleware/validate.js';
import { validateId } from '../middleware/validateId.js';
import { activeSchema, recurringSchema, recurringUpdateSchema } from '../validators/schemas.js';

export const recurringRoutes = Router();

recurringRoutes.get('/', recurring.list);
recurringRoutes.get('/upcoming', recurring.upcoming);
recurringRoutes.post('/', validateBody(recurringSchema), recurring.create);
recurringRoutes.post('/run', recurring.runNow);
recurringRoutes.patch('/:id', validateId('id'), validateBody(recurringUpdateSchema, { partial: true }), recurring.update);
recurringRoutes.patch('/:id/active', validateId('id'), validateBody(activeSchema), recurring.setActive);
recurringRoutes.delete('/:id', validateId('id'), recurring.remove);
