import { apiClient } from './client';
import type {
  AuthResponseData,
  LoginInput,
  RegisterInput,
  User,
} from '../features/auth/types';

interface Envelope<T> {
  data: T;
}

export async function registerUser(input: RegisterInput): Promise<AuthResponseData> {
  const response = await apiClient.post<Envelope<AuthResponseData>>('/auth/register', input);
  return response.data.data;
}

export async function loginUser(input: LoginInput): Promise<AuthResponseData> {
  const response = await apiClient.post<Envelope<AuthResponseData>>('/auth/login', input);
  return response.data.data;
}

export async function logoutUser(): Promise<void> {
  await apiClient.post('/auth/logout');
}

export async function fetchCurrentUser(): Promise<User> {
  const response = await apiClient.get<Envelope<User>>('/auth/me');
  return response.data.data;
}
