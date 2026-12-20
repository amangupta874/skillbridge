import { createContext, useContext, useEffect, useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getCurrentUser, login as apiLogin, register as apiRegister, logout as apiLogout } from '../api/auth.js';
import { onUnauthorized } from '../api/client.js';

const AuthContext = createContext(null);

export function isTransientSessionError(error) {
  return error?.status === 0 || (typeof error?.status === 'number' && error.status >= 500);
}

export function AuthProvider({ children, sessionRetryDelay = 3000 }) {
  const queryClient = useQueryClient();
  const [sessionExpired, setSessionExpired] = useState(false);

  const {
    data: user = null,
    isLoading,
    error: sessionError,
    failureCount,
    refetch,
  } = useQuery({
    queryKey: ['me'],
    queryFn: getCurrentUser,
    retry: (count, error) => isTransientSessionError(error) && count < 3,
    retryDelay: sessionRetryDelay,
    staleTime: 5 * 60 * 1000,
  });

  const clearSession = useCallback(() => {
    queryClient.setQueryData(['me'], null);
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
    queryClient.getMutationCache().clear();
  }, [queryClient]);

  useEffect(() => {
    onUnauthorized(() => {
      if (!queryClient.getQueryData(['me'])) return;
      setSessionExpired(true);
      clearSession();
    });
    return () => onUnauthorized(null);
  }, [clearSession, queryClient]);

  const login = useCallback(
    async (credentials) => {
      const data = await apiLogin(credentials);
      setSessionExpired(false);
      queryClient.setQueryData(['me'], data);
      return data;
    },
    [queryClient],
  );

  const register = useCallback(
    async (formData) => {
      const data = await apiRegister(formData);
      setSessionExpired(false);
      queryClient.setQueryData(['me'], data);
      return data;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    await apiLogout();
    setSessionExpired(false);
    clearSession();
  }, [clearSession]);

  const value = {
    user,
    isLoading,
    isWakingServer: isLoading && failureCount > 0,
    sessionError,
    sessionExpired,
    refetchUser: refetch,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

