import { z } from 'zod';

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().optional(),
  dueDate: z.string().trim().optional(),
  status: z.enum(['open', 'in-progress', 'completed']).optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().trim().optional(),
  dueDate: z.string().trim().optional(),
  status: z.enum(['open', 'in-progress', 'completed']).optional(),
  assignee: z.string().trim().nullable().optional(),
});
