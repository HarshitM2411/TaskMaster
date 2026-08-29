import { z } from 'zod';

export const addCommentSchema = z.object({
  text: z.string().trim().min(1, 'Comment text is required'),
});
