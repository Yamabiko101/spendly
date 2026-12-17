import { Router } from 'express';
import * as transactions from '../controllers/transactionController.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { validateId } from '../middleware/validateId.js';
import {
  bulkDeleteSchema,
  importSchema,
  transactionQuerySchema,
  transactionSchema,
} from '../validators/schemas.js';

export const transactionRoutes = Router();

transactionRoutes.get('/', validateQuery(transactionQuerySchema), transactions.list);
transactionRoutes.post('/', validateBody(transactionSchema), transactions.create);

// Fixed paths must come BEFORE "/:id", or Express would think "tags" is an id.
transactionRoutes.get('/tags', transactions.tags);
transactionRoutes.get('/suggestions', transactions.suggestions);
transactionRoutes.get('/export.csv', validateQuery(transactionQuerySchema), transactions.exportCsv);
transactionRoutes.post('/import', validateBody(importSchema), transactions.importCsv);
transactionRoutes.post('/bulk-delete', validateBody(bulkDeleteSchema), transactions.bulkDelete);

transactionRoutes.get('/:id', validateId('id'), transactions.getOne);
transactionRoutes.put('/:id', validateId('id'), validateBody(transactionSchema), transactions.update);
transactionRoutes.delete('/:id', validateId('id'), transactions.remove);
