import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { requireTeamMember } from '../middleware/authorize';
import {
  createTeamHandler,
  getMyTeamsHandler,
  getTeamHandler,
  addMemberHandler,
  removeMemberHandler,
} from '../controllers/team.controller';
import { createTaskHandler, listTeamTasksHandler } from '../controllers/task.controller';
import { validate } from '../middleware/validate';
import { createTeamSchema, addMemberSchema } from '../validation/team.schema';
import { createTaskSchema, listTasksQuerySchema } from '../validation/task.schema';

const router = Router();

router.use(authenticate);

router.post('/', validate(createTeamSchema), createTeamHandler);
router.get('/', getMyTeamsHandler);
router.get('/:teamId', requireTeamMember, getTeamHandler);
router.post('/:teamId/members', requireTeamMember, validate(addMemberSchema), addMemberHandler);
router.delete('/:teamId/members/:userId', requireTeamMember, removeMemberHandler);

router.post('/:teamId/tasks', requireTeamMember, validate(createTaskSchema), createTaskHandler);
router.get('/:teamId/tasks', requireTeamMember, validate(listTasksQuerySchema, 'query'), listTeamTasksHandler);

export default router;
