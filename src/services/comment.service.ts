import { Comment } from '../models/comment.model';
import { AppError } from '../utils/AppError';

export async function addComment(taskId: string, text: string, authorId: string) {
  if (!text || !text.trim()) {
    throw new AppError('Comment text is required', 400);
  }
  const comment = await Comment.create({ task: taskId, author: authorId, text });
  return comment;
}

export async function getCommentsForTask(taskId: string) {
  return Comment.find({ task: taskId }).sort({ createdAt: 1 });
}

export async function deleteComment(commentId: string, requestingUserId: string) {
  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  if (comment.author.toString() !== requestingUserId) {
    throw new AppError('Only the comment author can delete this comment', 403);
  }

  await comment.deleteOne();
  return comment;
}
