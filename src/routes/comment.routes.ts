import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { deleteCommentHandler } from '../controllers/comment.controller';

const router = Router();

router.use(authenticate);

router.delete('/:commentId', deleteCommentHandler);

export default router;
