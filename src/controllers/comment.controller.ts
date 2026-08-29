import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as commentService from '../services/comment.service';

export const addCommentHandler = asyncHandler(async (req: Request, res: Response) => {
  const comment = await commentService.addComment(req.params.taskId, req.body.text, req.user!.id);
  res.status(201).json({ success: true, data: { comment } });
});

export const getCommentsHandler = asyncHandler(async (req: Request, res: Response) => {
  const comments = await commentService.getCommentsForTask(req.params.taskId);
  res.status(200).json({ success: true, data: { comments } });
});

export const deleteCommentHandler = asyncHandler(async (req: Request, res: Response) => {
  await commentService.deleteComment(req.params.commentId, req.user!.id);
  res.status(200).json({ success: true, message: 'Comment deleted' });
});
