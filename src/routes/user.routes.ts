import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { getMe, updateMe } from '../controllers/user.controller';
import { getMyTasksHandler } from '../controllers/task.controller';
import { validate } from '../middleware/validate';
import { updateProfileSchema } from '../validation/user.schema';

const router = Router();

router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, validate(updateProfileSchema), updateMe);
router.get('/me/tasks', authenticate, getMyTasksHandler);

export default router;
