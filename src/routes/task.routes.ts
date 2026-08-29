import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { requireTaskAccess } from '../middleware/authorize';
import { upload } from '../middleware/upload';
import { getTaskHandler, updateTaskHandler, deleteTaskHandler } from '../controllers/task.controller';
import { addCommentHandler, getCommentsHandler } from '../controllers/comment.controller';
import { uploadAttachmentHandler, getAttachmentsHandler } from '../controllers/attachment.controller';
import { validate } from '../middleware/validate';
import { updateTaskSchema } from '../validation/task.schema';
import { addCommentSchema } from '../validation/comment.schema';

const router = Router();

router.use(authenticate);

router.get('/:taskId', requireTaskAccess, getTaskHandler);
router.patch('/:taskId', requireTaskAccess, validate(updateTaskSchema), updateTaskHandler);
router.delete('/:taskId', requireTaskAccess, deleteTaskHandler);

router.post('/:taskId/comments', requireTaskAccess, validate(addCommentSchema), addCommentHandler);
router.get('/:taskId/comments', requireTaskAccess, getCommentsHandler);

router.post('/:taskId/attachments', requireTaskAccess, upload.single('file'), uploadAttachmentHandler);
router.get('/:taskId/attachments', requireTaskAccess, getAttachmentsHandler);

export default router;
