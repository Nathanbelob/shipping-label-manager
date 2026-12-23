import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { logoutUser } from '../../../api/auth';
import { useAuth } from './useAuth';

export function useLogoutMutation() {
  const { clearSession } = useAuth();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: logoutUser,
    onSettled: () => {
      clearSession();
      navigate('/login', { replace: true });
    },
  });
}
