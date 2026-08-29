import { Request, Response, NextFunction } from 'express';
import { getTeamById, isTeamMember } from '../services/team.service';
import { getTaskById } from '../services/task.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const requireTeamMember = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const teamId = req.params.teamId;
  const team = await getTeamById(teamId);

  if (!isTeamMember(team, req.user!.id)) {
    throw new AppError('You are not a member of this team', 403);
  }

  req.team = team;
  next();
});

export const requireTaskAccess = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const task = await getTaskById(req.params.taskId);
  const team = await getTeamById(task.team.toString());

  if (!isTeamMember(team, req.user!.id)) {
    throw new AppError("You are not a member of this task's team", 403);
  }

  req.task = task;
  req.team = team;
  next();
});
