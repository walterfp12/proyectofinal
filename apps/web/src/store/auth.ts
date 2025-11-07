import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'TRIAGE' | 'MEDIC' | 'DISPLAY';
}

export type UserRole = User['role'];

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  setAuth: (data: { accessToken: string; refreshToken: string; user: User }) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setAuth: (data) => set({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user
      }),
      clearAuth: () => set({
        accessToken: null,
        refreshToken: null,
        user: null
      })
    }),
    {
      name: 'auth-storage'
    }
  )
);
