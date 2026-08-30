import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { docId, routeParam } from '../utils/request';
import * as taskService from '../services/task.service';
import { TaskStatus } from '../models/task.model';

export const createTaskHandler = asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.createTask(routeParam(req.params.teamId), req.body, docId(req.user!));
  res.status(201).json({ success: true, data: { task } });
});

export const listTeamTasksHandler = asyncHandler(async (req: Request, res: Response) => {
  const { status, search, sortBy, order, page, limit } = req.query;

  const result = await taskService.listTasksForTeam(routeParam(req.params.teamId), {
    status: status as TaskStatus | undefined,
    search: search as string | undefined,
    sortBy: sortBy as string | undefined,
    order: order as 'asc' | 'desc' | undefined,
    page: page !== undefined ? Number(page) : undefined,
    limit: limit !== undefined ? Number(limit) : undefined,
  });

  res.status(200).json({ success: true, data: result });
});

export const getTaskHandler = asyncHandler(async (req: Request, res: Response) => {
  res.status(200).json({ success: true, data: { task: req.task } });
});

export const updateTaskHandler = asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.updateTask(routeParam(req.params.taskId), req.body, docId(req.user!));
  res.status(200).json({ success: true, data: { task } });
});

export const deleteTaskHandler = asyncHandler(async (req: Request, res: Response) => {
  await taskService.deleteTask(routeParam(req.params.taskId), docId(req.user!));
  res.status(200).json({ success: true, message: 'Task deleted' });
});

export const getMyTasksHandler = asyncHandler(async (req: Request, res: Response) => {
  const tasks = await taskService.listTasksAssignedToUser(docId(req.user!));
  res.status(200).json({ success: true, data: { tasks } });
});
