import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { requireTaskAccess } from '../middleware/authorize';
import { getTaskHandler, updateTaskHandler, deleteTaskHandler } from '../controllers/task.controller';

const router = Router();

router.use(authenticate);

router.get('/:taskId', requireTaskAccess, getTaskHandler);
router.patch('/:taskId', requireTaskAccess, updateTaskHandler);
router.delete('/:taskId', requireTaskAccess, deleteTaskHandler);

export default router;
