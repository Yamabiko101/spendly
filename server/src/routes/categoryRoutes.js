import { Router } from 'express';
import * as categories from '../controllers/categoryController.js';
import { validateBody } from '../middleware/validate.js';
import { validateId } from '../middleware/validateId.js';
import { categorySchema, categoryUpdateSchema } from '../validators/schemas.js';

export const categoryRoutes = Router();

categoryRoutes.get('/', categories.list);
categoryRoutes.post('/', validateBody(categorySchema), categories.create);
categoryRoutes.patch('/:id', validateId('id'), validateBody(categoryUpdateSchema, { partial: true }), categories.update);
categoryRoutes.delete('/:id', validateId('id'), categories.remove);
