import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { fetchCurrentUser } from '../../../api/auth';
import {
  clearStoredToken,
  getStoredToken,
  onUnauthorized,
  setStoredToken,
} from '../../../api/client';
import type { User } from '../types';

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  setSession: (user: User, token: string) => void;
  clearSession: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(() =>
    Boolean(getStoredToken()),
  );

  const clearSession = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const setSession = useCallback(
    (nextUser: User, nextToken: string) => {
      queryClient.clear();
      setStoredToken(nextToken);
      setToken(nextToken);
      setUser(nextUser);
      setIsInitializing(false);
    },
    [queryClient],
  );

  useEffect(() => {
    return onUnauthorized(() => {
      clearSession();
    });
  }, [clearSession]);

  useEffect(() => {
    if (!token) {
      setIsInitializing(false);
      return;
    }

    if (user) {
      setIsInitializing(false);
      return;
    }

    let cancelled = false;
    setIsInitializing(true);

    fetchCurrentUser()
      .then((currentUser) => {
        if (!cancelled) {
          setUser(currentUser);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearSession();
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsInitializing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, user, clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isInitializing,
      setSession,
      clearSession,
    }),
    [user, token, isInitializing, setSession, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
