import { act } from '@testing-library/react';
import { selectIsAuthenticated, useAdminAuthStore } from './admin-auth';

beforeEach(() => act(() => useAdminAuthStore.getState().logout()));

it('setSession stores token/expiry/email and marks authenticated', () => {
  const future = new Date(Date.now() + 60_000).toISOString();
  act(() => useAdminAuthStore.getState().setSession('tok-123', future, 'admin@bakedmanila.ph'));

  const state = useAdminAuthStore.getState();
  expect(state.token).toBe('tok-123');
  expect(state.expiresAtUtc).toBe(future);
  expect(state.email).toBe('admin@bakedmanila.ph');
  expect(selectIsAuthenticated(state)).toBe(true);
});

it('selectIsAuthenticated is false when expiresAtUtc is in the past', () => {
  const past = new Date(Date.now() - 60_000).toISOString();
  act(() => useAdminAuthStore.getState().setSession('tok-123', past, 'admin@bakedmanila.ph'));

  expect(selectIsAuthenticated(useAdminAuthStore.getState())).toBe(false);
});

it('selectIsAuthenticated is false when no token is present', () => {
  expect(selectIsAuthenticated(useAdminAuthStore.getState())).toBe(false);
});

it('logout clears the session', () => {
  const future = new Date(Date.now() + 60_000).toISOString();
  act(() => {
    useAdminAuthStore.getState().setSession('tok-123', future, 'admin@bakedmanila.ph');
    useAdminAuthStore.getState().logout();
  });

  const state = useAdminAuthStore.getState();
  expect(state.token).toBeUndefined();
  expect(state.expiresAtUtc).toBeUndefined();
  expect(state.email).toBeUndefined();
  expect(selectIsAuthenticated(state)).toBe(false);
});
