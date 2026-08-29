import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { getMe, updateMe } from '../controllers/user.controller';
import { getMyTasksHandler } from '../controllers/task.controller';

const router = Router();

router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, updateMe);
router.get('/me/tasks', authenticate, getMyTasksHandler);

export default router;
