import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { requireTaskAccess } from '../middleware/authorize';
import { getTaskHandler, updateTaskHandler, deleteTaskHandler } from '../controllers/task.controller';
import { addCommentHandler, getCommentsHandler } from '../controllers/comment.controller';

const router = Router();

router.use(authenticate);

router.get('/:taskId', requireTaskAccess, getTaskHandler);
router.patch('/:taskId', requireTaskAccess, updateTaskHandler);
router.delete('/:taskId', requireTaskAccess, deleteTaskHandler);

router.post('/:taskId/comments', requireTaskAccess, addCommentHandler);
router.get('/:taskId/comments', requireTaskAccess, getCommentsHandler);

export default router;
