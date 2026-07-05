import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, vi } from 'vitest';
import { login } from '../../api/auth';
import { ApiError } from '../../api/client';
import { useAdminAuthStore } from '../../stores/admin-auth';
import { AdminLoginPage } from './admin-login-page';

vi.mock('../../api/auth');

const mockLogin = vi.mocked(login);

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-probe">{location.pathname}</div>;
}

function renderLoginPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/login']}>
      <Routes>
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/orders" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  act(() => useAdminAuthStore.getState().logout());
});

async function submitLogin(email: string, password: string) {
  await userEvent.type(screen.getByLabelText(/email/i), email);
  await userEvent.type(screen.getByLabelText(/password/i), password);
  await userEvent.click(screen.getByRole('button', { name: /log in/i }));
}

it('stores the session and navigates to /admin/orders on a successful login', async () => {
  mockLogin.mockResolvedValue({ token: 'tok-123', expiresAtUtc: '2099-01-01T00:00:00Z' });

  renderLoginPage();

  await submitLogin('admin@bakedmanila.ph', 'password1');

  expect(await screen.findByTestId('location-probe')).toHaveTextContent('/admin/orders');
  expect(useAdminAuthStore.getState().token).toBe('tok-123');
  expect(useAdminAuthStore.getState().email).toBe('admin@bakedmanila.ph');
});

it('shows the exact wrong-credentials copy on a 401 and stores no session', async () => {
  mockLogin.mockRejectedValue(new ApiError(401, 'Unauthorized'));

  renderLoginPage();

  await submitLogin('admin@bakedmanila.ph', 'wrong-password');

  expect(await screen.findByText('Wrong email or password.')).toBeInTheDocument();
  expect(useAdminAuthStore.getState().token).toBeUndefined();
});

it('shows the exact rate-limit copy on a 429', async () => {
  mockLogin.mockRejectedValue(new ApiError(429, 'Too Many Requests'));

  renderLoginPage();

  await submitLogin('admin@bakedmanila.ph', 'password1');

  expect(
    await screen.findByText('Too many attempts — wait a few minutes.'),
  ).toBeInTheDocument();
});

it('clears a previous error when retrying submission', async () => {
  mockLogin.mockRejectedValueOnce(new ApiError(401, 'Unauthorized'));
  mockLogin.mockResolvedValueOnce({ token: 'tok-123', expiresAtUtc: '2099-01-01T00:00:00Z' });

  renderLoginPage();

  await submitLogin('admin@bakedmanila.ph', 'wrong-password');
  expect(await screen.findByText('Wrong email or password.')).toBeInTheDocument();

  await userEvent.clear(screen.getByLabelText(/password/i));
  await userEvent.type(screen.getByLabelText(/password/i), 'correct-password');
  await userEvent.click(screen.getByRole('button', { name: /log in/i }));

  expect(screen.queryByText('Wrong email or password.')).not.toBeInTheDocument();
  expect(await screen.findByTestId('location-probe')).toHaveTextContent('/admin/orders');
});

it('redirects an already-authenticated visitor straight to /admin/orders', () => {
  const future = new Date(Date.now() + 60_000).toISOString();
  act(() => useAdminAuthStore.getState().setSession('tok-123', future, 'admin@bakedmanila.ph'));

  renderLoginPage();

  expect(screen.getByTestId('location-probe')).toHaveTextContent('/admin/orders');
});

it('shows the session-expired message when redirected here with that reason', () => {
  render(
    <MemoryRouter
      initialEntries={[{ pathname: '/admin/login', state: { reason: 'expired' } }]}
    >
      <Routes>
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/orders" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );

  expect(screen.getByRole('alert')).toHaveTextContent('Session expired — please sign in again.');
});
