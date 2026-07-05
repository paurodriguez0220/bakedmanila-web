import type { ReactElement } from 'react';
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router';
import { selectIsAuthenticated, useAdminAuthStore } from '../../stores/admin-auth';

const NAV_LINK_CLASS = 'flex min-h-11 items-center px-3 text-sm font-medium text-cream';
const NAV_LINK_ACTIVE_CLASS = 'text-gold-bright';

function navLinkClassName({ isActive }: { isActive: boolean }): string {
  return isActive ? `${NAV_LINK_CLASS} ${NAV_LINK_ACTIVE_CLASS}` : NAV_LINK_CLASS;
}

export function AdminLayout(): ReactElement {
  const isAuthenticated = useAdminAuthStore(selectIsAuthenticated);
  const logout = useAdminAuthStore((state) => state.logout);
  const navigate = useNavigate();

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  function handleLogout(): void {
    logout();
    navigate('/admin/login');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-ink text-cream">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-6 py-3">
          <span className="font-display text-xl">BakedManila — Admin</span>
          <nav className="flex items-center gap-2">
            <NavLink to="/admin/orders" className={navLinkClassName}>
              Orders
            </NavLink>
            <NavLink to="/admin/products" className={navLinkClassName}>
              Products
            </NavLink>
          </nav>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-11 rounded-full border border-cream px-4 text-sm font-medium text-cream active:bg-cream/10"
          >
            Logout
          </button>
        </div>
      </header>
      <div className="flex-1 bg-cream">
        <Outlet />
      </div>
    </div>
  );
}
