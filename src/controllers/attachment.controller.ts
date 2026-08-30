import { Request, Response } from 'express';
import fs from 'fs';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { sanitizeFileName } from '../middleware/upload';
import { docId, routeParam } from '../utils/request';
import * as attachmentService from '../services/attachment.service';

export const uploadAttachmentHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new AppError('No file was uploaded', 400);
  }

  const attachment = await attachmentService.addAttachment(
    routeParam(req.params.taskId),
    {
      fileName: sanitizeFileName(req.file.originalname),
      filePath: req.file.path,
      mimeType: req.file.mimetype,
      size: req.file.size,
    },
    docId(req.user!)
  );

  res.status(201).json({ success: true, data: { attachment } });
});

export const getAttachmentsHandler = asyncHandler(async (req: Request, res: Response) => {
  const attachments = await attachmentService.getAttachmentsForTask(routeParam(req.params.taskId));
  res.status(200).json({ success: true, data: { attachments } });
});

export const deleteAttachmentHandler = asyncHandler(async (req: Request, res: Response) => {
  await attachmentService.deleteAttachment(routeParam(req.params.attachmentId), docId(req.user!));
  res.status(200).json({ success: true, message: 'Attachment deleted' });
});

export const downloadAttachmentHandler = asyncHandler(async (req: Request, res: Response) => {
  const attachment = req.attachment!;
  if (!fs.existsSync(attachment.filePath)) {
    throw new AppError('File is no longer available', 404);
  }
  res.download(attachment.filePath, attachment.fileName);
});
