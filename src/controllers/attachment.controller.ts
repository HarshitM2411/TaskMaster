import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import * as attachmentService from '../services/attachment.service';

export const uploadAttachmentHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new AppError('No file was uploaded', 400);
  }

  const attachment = await attachmentService.addAttachment(
    req.params.taskId,
    {
      fileName: req.file.originalname,
      filePath: req.file.path,
      mimeType: req.file.mimetype,
      size: req.file.size,
    },
    req.user!.id
  );

  res.status(201).json({ success: true, data: { attachment } });
});

export const getAttachmentsHandler = asyncHandler(async (req: Request, res: Response) => {
  const attachments = await attachmentService.getAttachmentsForTask(req.params.taskId);
  res.status(200).json({ success: true, data: { attachments } });
});

export const deleteAttachmentHandler = asyncHandler(async (req: Request, res: Response) => {
  await attachmentService.deleteAttachment(req.params.attachmentId, req.user!.id);
  res.status(200).json({ success: true, message: 'Attachment deleted' });
});
