import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { deleteAttachmentHandler } from '../controllers/attachment.controller';

const router = Router();

router.use(authenticate);

router.delete('/:attachmentId', deleteAttachmentHandler);

export default router;
