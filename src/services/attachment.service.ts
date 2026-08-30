import fs from 'fs';
import { Attachment } from '../models/attachment.model';
import { AppError } from '../utils/AppError';

interface FileMeta {
  fileName: string;
  filePath: string;
  mimeType: string;
  size: number;
}

export async function addAttachment(taskId: string, fileMeta: FileMeta, uploaderId: string) {
  const attachment = await Attachment.create({
    task: taskId,
    uploadedBy: uploaderId,
    ...fileMeta,
  });
  return attachment;
}

export async function getAttachmentById(attachmentId: string) {
  const attachment = await Attachment.findById(attachmentId);
  if (!attachment) {
    throw new AppError('Attachment not found', 404);
  }
  return attachment;
}

export async function getAttachmentsForTask(taskId: string) {
  return Attachment.find({ task: taskId }).sort({ createdAt: -1 });
}

export async function deleteAttachment(attachmentId: string, requestingUserId: string) {
  const attachment = await Attachment.findById(attachmentId);
  if (!attachment) {
    throw new AppError('Attachment not found', 404);
  }

  if (attachment.uploadedBy.toString() !== requestingUserId) {
    throw new AppError('Only the uploader can delete this attachment', 403);
  }

  if (fs.existsSync(attachment.filePath)) {
    fs.unlinkSync(attachment.filePath);
  }

  await attachment.deleteOne();
  return attachment;
}
