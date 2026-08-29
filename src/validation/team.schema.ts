import { z } from 'zod';

export const createTeamSchema = z.object({
  name: z.string().trim().min(1, 'Team name is required'),
  description: z.string().trim().optional(),
});

export const addMemberSchema = z.object({
  userId: z.string().trim().min(1, 'userId is required'),
});
