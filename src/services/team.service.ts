import { ITeam, Team } from '../models/team.model';
import { User } from '../models/user.model';
import { AppError } from '../utils/AppError';

interface CreateTeamInput {
  name: string;
  description?: string;
}

export async function createTeam(input: CreateTeamInput, ownerId: string) {
  const team = await Team.create({
    name: input.name,
    description: input.description,
    owner: ownerId,
    members: [{ user: ownerId, joinedAt: new Date() }],
  });
  return team;
}

export async function getTeamsForUser(userId: string) {
  return Team.find({
    $or: [{ owner: userId }, { 'members.user': userId }],
  });
}

export async function getTeamById(teamId: string) {
  const team = await Team.findById(teamId);
  if (!team) {
    throw new AppError('Team not found', 404);
  }
  return team;
}

export function isTeamMember(team: ITeam, userId: string): boolean {
  if (team.owner.toString() === userId) return true;
  return team.members.some((m) => m.user.toString() === userId);
}

export async function addMember(teamId: string, memberUserId: string, requestingUserId: string) {
  const team = await getTeamById(teamId);

  if (team.owner.toString() !== requestingUserId) {
    throw new AppError('Only the team owner can add members', 403);
  }

  const userToAdd = await User.findById(memberUserId);
  if (!userToAdd) {
    throw new AppError('User to add does not exist', 404);
  }

  if (isTeamMember(team, memberUserId)) {
    throw new AppError('User is already a member of this team', 400);
  }

  team.members.push({ user: userToAdd._id, joinedAt: new Date() });
  await team.save();
  return team;
}

export async function removeMember(teamId: string, memberUserId: string, requestingUserId: string) {
  const team = await getTeamById(teamId);

  if (team.owner.toString() !== requestingUserId) {
    throw new AppError('Only the team owner can remove members', 403);
  }

  if (team.owner.toString() === memberUserId) {
    throw new AppError('Cannot remove the team owner', 400);
  }

  const index = team.members.findIndex((m) => m.user.toString() === memberUserId);
  if (index === -1) {
    throw new AppError('User is not a member of this team', 404);
  }

  team.members.splice(index, 1);
  await team.save();
  return team;
}
