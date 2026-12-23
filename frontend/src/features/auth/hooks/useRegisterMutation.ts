import { useMutation } from '@tanstack/react-query';
import { registerUser } from '../../../api/auth';
import type { ApiError } from '../../../api/client';
import type { AuthResponseData, RegisterInput } from '../types';
import { useAuth } from './useAuth';

export function useRegisterMutation() {
  const { setSession } = useAuth();

  return useMutation<AuthResponseData, ApiError, RegisterInput>({
    mutationFn: registerUser,
    onSuccess: (data) => {
      setSession(data.user, data.token);
    },
  });
}
