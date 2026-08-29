import { Task } from '../models/task.model';
import { AppError } from '../utils/AppError';
import { getTeamById, isTeamMember } from './team.service';
import { emitToUser } from '../realtime/socket';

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
  assignee?: string | null;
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

interface ListTasksOptions {
  status?: string;
  search?: string;
  sortBy?: string;
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

const ALLOWED_SORT_FIELDS = ['createdAt', 'updatedAt', 'dueDate', 'title', 'status'];

export async function listTasksForTeam(teamId: string, options: ListTasksOptions = {}) {
  const query: Record<string, unknown> = { team: teamId };

  if (options.status) {
    query.status = options.status;
  }

  if (options.search) {
    // Escape regex special characters so user input can't break the pattern or cause unexpected matches
    const escaped = options.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [{ title: regex }, { description: regex }];
  }

  // Whitelist sortBy so users can't sort by arbitrary/internal fields
  const sortField = options.sortBy && ALLOWED_SORT_FIELDS.includes(options.sortBy) ? options.sortBy : 'createdAt';
  const sortOrder: 1 | -1 = options.order === 'asc' ? 1 : -1;

  const page = options.page && options.page > 0 ? options.page : 1;
  const limit = options.limit && options.limit > 0 ? options.limit : 20;
  const skip = (page - 1) * limit;

  const [tasks, total] = await Promise.all([
    Task.find(query)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit),
    Task.countDocuments(query),
  ]);

  return { tasks, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function updateTask(taskId: string, updates: UpdateTaskInput) {
  const task = await getTaskById(taskId);
  const previousAssignee = task.assignee ? task.assignee.toString() : null;

  // Validate the assignee is actually a member of this task's team before allowing the assignment
  if (updates.assignee !== undefined && updates.assignee !== null) {
    const team = await getTeamById(task.team.toString());
    if (!isTeamMember(team, updates.assignee)) {
      throw new AppError("Assignee must be a member of the task's team", 400);
    }
  }

  Object.assign(task, updates);
  await task.save();

  const currentAssignee = task.assignee ? task.assignee.toString() : null;
  if (currentAssignee) {
    // Distinguish "just got assigned to you" from "a task you're already on was edited" —
    // the frontend can show a different notification for each.
    const event = currentAssignee !== previousAssignee ? 'task:assigned' : 'task:updated';
    emitToUser(currentAssignee, event, { task });
  }

  return task;
}

export async function listTasksAssignedToUser(userId: string) {
  return Task.find({ assignee: userId }).sort({ createdAt: -1 });
}

export async function deleteTask(taskId: string) {
  const task = await Task.findByIdAndDelete(taskId);
  if (!task) {
    throw new AppError('Task not found', 404);
  }
  return task;
}
