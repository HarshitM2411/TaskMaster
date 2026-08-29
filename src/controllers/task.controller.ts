import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as taskService from '../services/task.service';

export const createTaskHandler = asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.createTask(req.params.teamId, req.body, req.user!.id);
  res.status(201).json({ success: true, data: { task } });
});

export const listTeamTasksHandler = asyncHandler(async (req: Request, res: Response) => {
  const tasks = await taskService.listTasksForTeam(req.params.teamId);
  res.status(200).json({ success: true, data: { tasks } });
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
