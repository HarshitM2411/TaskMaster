import { Task } from '../models/task.model';
import { AppError } from '../utils/AppError';

interface CreateTaskInput {
  title: string;
  description?: string;
  dueDate?: string;
  status?: string;
}

interface UpdateTaskInput {
  title?: string;
  description?: string;
  dueDate?: string;
  status?: string;
}

export async function createTask(teamId: string, input: CreateTaskInput, creatorId: string) {
  const task = await Task.create({
    ...input,
    team: teamId,
    createdBy: creatorId,
  });
  return task;
}

export async function getTaskById(taskId: string) {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new AppError('Task not found', 404);
  }
  return task;
}

export async function listTasksForTeam(teamId: string) {
  return Task.find({ team: teamId }).sort({ createdAt: -1 });
}

export async function updateTask(taskId: string, updates: UpdateTaskInput) {
  const task = await Task.findByIdAndUpdate(taskId, updates, {
    new: true,
    runValidators: true,
  });
  if (!task) {
    throw new AppError('Task not found', 404);
  }
  return task;
}

export async function deleteTask(taskId: string) {
  const task = await Task.findByIdAndDelete(taskId);
  if (!task) {
    throw new AppError('Task not found', 404);
  }
  return task;
}
