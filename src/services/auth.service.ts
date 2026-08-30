import { User } from '../models/user.model';
import { AppError } from '../utils/AppError';
import { signToken } from '../utils/jwt';
import { docId } from '../utils/request';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

interface LoginInput {
  email: string;
  password: string;
}

export async function register(input: RegisterInput) {
  const existing = await User.findOne({ email: input.email });
  if (existing) {
    throw new AppError('Email is already registered', 400);
  }

  const user = await User.create(input);
  const token = signToken({ userId: docId(user) });

  return { user, token };
}

export async function login(input: LoginInput) {
  const user = await User.findOne({ email: input.email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await user.comparePassword(input.password);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken({ userId: docId(user) });
  return { user, token };
}
