import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as taskService from '../services/task.service';

export const createTaskHandler = asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.createTask(req.params.teamId, req.body, req.user!.id);
  res.status(201).json({ success: true, data: { task } });
});

export const listTeamTasksHandler = asyncHandler(async (req: Request, res: Response) => {
  const { status, search, sortBy, order, page, limit } = req.query;

  const result = await taskService.listTasksForTeam(req.params.teamId, {
    status: status as string | undefined,
    search: search as string | undefined,
    sortBy: sortBy as string | undefined,
    order: order as 'asc' | 'desc' | undefined,
    page: page ? parseInt(page as string, 10) : undefined,
    limit: limit ? parseInt(limit as string, 10) : undefined,
  });

  res.status(200).json({ success: true, data: result });
});

export const getTaskHandler = asyncHandler(async (req: Request, res: Response) => {
  res.status(200).json({ success: true, data: { task: req.task } });
});

export const updateTaskHandler = asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.updateTask(req.params.taskId, req.body);
  res.status(200).json({ success: true, data: { task } });
});

export const deleteTaskHandler = asyncHandler(async (req: Request, res: Response) => {
  await taskService.deleteTask(req.params.taskId);
  res.status(200).json({ success: true, message: 'Task deleted' });
});

export const getMyTasksHandler = asyncHandler(async (req: Request, res: Response) => {
  const tasks = await taskService.listTasksAssignedToUser(req.user!.id);
  res.status(200).json({ success: true, data: { tasks } });
});
