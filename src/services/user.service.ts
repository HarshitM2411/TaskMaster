import { User } from '../models/user.model';
import { AppError } from '../utils/AppError';

interface UpdateProfileInput {
  name?: string;
}

export async function getProfile(userId: string) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user;
}

export async function updateProfile(userId: string, updates: UpdateProfileInput) {
  const $set: { name?: string } = {};
  if (updates.name !== undefined) {
    $set.name = updates.name;
  }

  const user = await User.findByIdAndUpdate(userId, { $set }, {
    new: true,
    runValidators: true,
  });
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user;
}
