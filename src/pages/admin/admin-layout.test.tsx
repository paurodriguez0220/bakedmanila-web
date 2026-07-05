import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach } from 'vitest';
import { useAdminAuthStore } from '../../stores/admin-auth';
import { AdminLayout } from './admin-layout';

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-probe">{location.pathname}</div>;
}

function renderAdminLayout(initialEntry = '/admin/orders') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/admin/login" element={<LocationProbe />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="orders" element={<div>Orders content</div>} />
          <Route path="products" element={<div>Products content</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => act(() => useAdminAuthStore.getState().logout()));

it('redirects to /admin/login when the visitor is not authenticated', () => {
  renderAdminLayout();

  expect(screen.getByTestId('location-probe')).toHaveTextContent('/admin/login');
});

it('renders the top bar and the matched outlet when authenticated', () => {
  const future = new Date(Date.now() + 60_000).toISOString();
  act(() => useAdminAuthStore.getState().setSession('tok-123', future, 'admin@bakedmanila.ph'));

  renderAdminLayout();

  expect(screen.getByText('BakedManila — Admin')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Orders' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Products' })).toBeInTheDocument();
  expect(screen.getByText('Orders content')).toBeInTheDocument();
});

it('logs out and navigates to /admin/login when Logout is clicked', async () => {
  const future = new Date(Date.now() + 60_000).toISOString();
  act(() => useAdminAuthStore.getState().setSession('tok-123', future, 'admin@bakedmanila.ph'));

  renderAdminLayout();

  await userEvent.click(screen.getByRole('button', { name: /logout/i }));

  expect(screen.getByTestId('location-probe')).toHaveTextContent('/admin/login');
  expect(useAdminAuthStore.getState().token).toBeUndefined();
});
