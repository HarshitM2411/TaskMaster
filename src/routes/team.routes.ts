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

const router = Router();

router.use(authenticate);

router.post('/', createTeamHandler);
router.get('/', getMyTeamsHandler);
router.get('/:teamId', requireTeamMember, getTeamHandler);
router.post('/:teamId/members', requireTeamMember, addMemberHandler);
router.delete('/:teamId/members/:userId', requireTeamMember, removeMemberHandler);

router.post('/:teamId/tasks', requireTeamMember, createTaskHandler);
router.get('/:teamId/tasks', requireTeamMember, listTeamTasksHandler);

export default router;
