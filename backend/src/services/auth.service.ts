import bcrypt from 'bcryptjs';
import { AppError } from '../errors/AppError';
import { userRepository } from '../repositories/user.repository';
import { RegisterInput } from '../validation/auth.schemas';
import { LoginInput } from '../validation/auth.schemas';
import { signToken } from './token.service';

const SALT_ROUNDS = 10;

export async function register(input: RegisterInput) {
  const existing = await userRepository.findByEmail(input.email);
  if (existing) {
    throw new AppError(409, 'Email already registered');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const user = await userRepository.create({
    name: input.name,
    email: input.email,
    passwordHash,
  });

  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
export async function login({ email, password }: LoginInput) {
  const user = await userRepository.findByEmail(email);
  const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !valid) {
    throw new AppError(401, 'Invalid email or password');
  }

  return {
    token: signToken({ id: user.id, role: user.role }),
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}

export async function getProfile(id: number) {
  const user = await userRepository.findById(id);
  if (!user) throw new AppError(401, 'User no longer exists');
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}