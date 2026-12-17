import { Router } from 'express';
import * as groups from '../controllers/groupController.js';
import { validateBody } from '../middleware/validate.js';
import { validateId } from '../middleware/validateId.js';
import {
  groupExpenseSchema,
  groupSchema,
  groupUpdateSchema,
  memberSchema,
  settleSchema,
} from '../validators/schemas.js';

export const groupRoutes = Router();

groupRoutes.get('/', groups.list);
groupRoutes.post('/', validateBody(groupSchema), groups.create);
groupRoutes.get('/:id', validateId('id'), groups.getOne);
groupRoutes.patch('/:id', validateId('id'), validateBody(groupUpdateSchema, { partial: true }), groups.update);
groupRoutes.delete('/:id', validateId('id'), groups.remove);

groupRoutes.post('/:id/members', validateId('id'), validateBody(memberSchema), groups.addMember);
groupRoutes.delete('/:id/members/:memberId', validateId('id', 'memberId'), groups.removeMember);

groupRoutes.post('/:id/expenses', validateId('id'), validateBody(groupExpenseSchema), groups.addExpense);
groupRoutes.delete('/:id/expenses/:expenseId', validateId('id', 'expenseId'), groups.removeExpense);

groupRoutes.post('/:id/settle', validateId('id'), validateBody(settleSchema), groups.settle);
