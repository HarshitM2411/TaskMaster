import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { requireAttachmentAccess } from '../middleware/authorize';
import { deleteAttachmentHandler, downloadAttachmentHandler } from '../controllers/attachment.controller';

const router = Router();

router.use(authenticate);

router.get('/:attachmentId/download', requireAttachmentAccess, downloadAttachmentHandler);
router.delete('/:attachmentId', requireAttachmentAccess, deleteAttachmentHandler);

export default router;
