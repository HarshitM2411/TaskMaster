import { Request, Response, NextFunction } from 'express';
import { getTeamById, isTeamMember } from '../services/team.service';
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
