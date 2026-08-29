import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as teamService from '../services/team.service';

export const createTeamHandler = asyncHandler(async (req: Request, res: Response) => {
  const team = await teamService.createTeam(req.body, req.user!.id);
  res.status(201).json({ success: true, data: { team } });
});

export const getMyTeamsHandler = asyncHandler(async (req: Request, res: Response) => {
  const teams = await teamService.getTeamsForUser(req.user!.id);
  res.status(200).json({ success: true, data: { teams } });
});

export const getTeamHandler = asyncHandler(async (req: Request, res: Response) => {
  const team = await teamService.getTeamById(req.params.teamId);
  res.status(200).json({ success: true, data: { team } });
});

export const addMemberHandler = asyncHandler(async (req: Request, res: Response) => {
  const team = await teamService.addMember(req.params.teamId, req.body.userId, req.user!.id);
  res.status(200).json({ success: true, data: { team } });
});

export const removeMemberHandler = asyncHandler(async (req: Request, res: Response) => {
  const team = await teamService.removeMember(req.params.teamId, req.params.userId, req.user!.id);
  res.status(200).json({ success: true, data: { team } });
});
