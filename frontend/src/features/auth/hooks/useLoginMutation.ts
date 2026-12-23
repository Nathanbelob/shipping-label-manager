import { useMutation } from '@tanstack/react-query';
import { loginUser } from '../../../api/auth';
import type { ApiError } from '../../../api/client';
import type { AuthResponseData, LoginInput } from '../types';
import { useAuth } from './useAuth';

export function useLoginMutation() {
  const { setSession } = useAuth();

  return useMutation<AuthResponseData, ApiError, LoginInput>({
    mutationFn: loginUser,
    onSuccess: (data) => {
      setSession(data.user, data.token);
    },
  });
}
