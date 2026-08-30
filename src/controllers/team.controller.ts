import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { docId, routeParam } from '../utils/request';
import * as teamService from '../services/team.service';

export const createTeamHandler = asyncHandler(async (req: Request, res: Response) => {
  const team = await teamService.createTeam(req.body, docId(req.user!));
  res.status(201).json({ success: true, data: { team } });
});

export const getMyTeamsHandler = asyncHandler(async (req: Request, res: Response) => {
  const teams = await teamService.getTeamsForUser(docId(req.user!));
  res.status(200).json({ success: true, data: { teams } });
});

export const getTeamHandler = asyncHandler(async (req: Request, res: Response) => {
  const team = await teamService.getTeamById(routeParam(req.params.teamId));
  res.status(200).json({ success: true, data: { team } });
});

export const addMemberHandler = asyncHandler(async (req: Request, res: Response) => {
  const team = await teamService.addMember(routeParam(req.params.teamId), req.body.userId, docId(req.user!));
  res.status(200).json({ success: true, data: { team } });
});

export const removeMemberHandler = asyncHandler(async (req: Request, res: Response) => {
  const team = await teamService.removeMember(
    routeParam(req.params.teamId),
    routeParam(req.params.userId),
    docId(req.user!)
  );
  res.status(200).json({ success: true, data: { team } });
});
