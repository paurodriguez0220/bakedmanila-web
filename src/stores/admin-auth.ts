import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { persist } from 'zustand/middleware';

interface AdminAuthState {
  token?: string;
  expiresAtUtc?: string;
  email?: string;
  setSession(token: string, expiresAtUtc: string, email: string): void;
  logout(): void;
}

export const useAdminAuthStore: UseBoundStore<StoreApi<AdminAuthState>> = create<AdminAuthState>()(
  persist(
    (set) => ({
      token: undefined,
      expiresAtUtc: undefined,
      email: undefined,
      setSession: (token, expiresAtUtc, email) => set({ token, expiresAtUtc, email }),
      logout: () => set({ token: undefined, expiresAtUtc: undefined, email: undefined }),
    }),
    { name: 'bakedmanila-admin-auth', version: 1 },
  ),
);

export function selectIsAuthenticated(state: AdminAuthState): boolean {
  return !!state.token && !!state.expiresAtUtc && new Date(state.expiresAtUtc) > new Date();
}
