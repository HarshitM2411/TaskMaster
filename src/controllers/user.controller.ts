import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { docId } from '../utils/request';
import * as userService from '../services/user.service';

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.getProfile(docId(req.user!));
  res.status(200).json({ success: true, data: { user } });
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.updateProfile(docId(req.user!), req.body);
  res.status(200).json({ success: true, data: { user } });
});
