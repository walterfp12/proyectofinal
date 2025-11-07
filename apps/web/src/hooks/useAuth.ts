import { useMemo, useCallback } from 'react';
import { useAuthStore } from '../store/auth';
import { disconnectSocket } from '../services/socket';

export const useAuth = () => {
  const { user, accessToken, refreshToken, setAuth, clearAuth } = useAuthStore();

  const handleLogout = useCallback(() => {
    clearAuth();
    disconnectSocket();
  }, [clearAuth]);

  return useMemo(
    () => ({
      user,
      accessToken,
      refreshToken,
      isAuthenticated: Boolean(accessToken && user),
      setAuth,
      clearAuth,
      logout: handleLogout
    }),
    [user, accessToken, refreshToken, setAuth, clearAuth, handleLogout]
  );
};
