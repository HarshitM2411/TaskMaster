import { Request, Response, NextFunction } from 'express';
import { getTeamById, isTeamMember } from '../services/team.service';
import { getTaskById } from '../services/task.service';
import { getAttachmentById } from '../services/attachment.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { docId, routeParam } from '../utils/request';

export const requireTeamMember = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const teamId = routeParam(req.params.teamId);
  const team = await getTeamById(teamId);

  if (!isTeamMember(team, docId(req.user!))) {
    throw new AppError('You are not a member of this team', 403);
  }

  req.team = team;
  next();
});

export const requireTaskAccess = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const task = await getTaskById(routeParam(req.params.taskId));
  const team = await getTeamById(task.team.toString());

  if (!isTeamMember(team, docId(req.user!))) {
    throw new AppError("You are not a member of this task's team", 403);
  }

  req.task = task;
  req.team = team;
  next();
});

export const requireAttachmentAccess = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const attachment = await getAttachmentById(routeParam(req.params.attachmentId));
  const task = await getTaskById(attachment.task.toString());
  const team = await getTeamById(task.team.toString());

  if (!isTeamMember(team, docId(req.user!))) {
    throw new AppError("You are not a member of this attachment's team", 403);
  }

  req.attachment = attachment;
  req.task = task;
  req.team = team;
  next();
});
