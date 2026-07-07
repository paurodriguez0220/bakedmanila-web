import type { ReactElement } from 'react';
import { useEffect, useRef } from 'react';
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router';
import { selectIsAuthenticated, useAdminAuthStore } from '../../stores/admin-auth';

const NAV_LINK_CLASS = 'flex min-h-11 items-center px-3 text-sm font-medium text-cream';
const NAV_LINK_ACTIVE_CLASS = 'text-gold-bright';

function navLinkClassName({ isActive }: { isActive: boolean }): string {
  return isActive ? `${NAV_LINK_CLASS} ${NAV_LINK_ACTIVE_CLASS}` : NAV_LINK_CLASS;
}

export function AdminLayout(): ReactElement {
  const token = useAdminAuthStore((state) => state.token);
  const expiresAtUtc = useAdminAuthStore((state) => state.expiresAtUtc);
  const isAuthenticated = useAdminAuthStore(selectIsAuthenticated);
  const logout = useAdminAuthStore((state) => state.logout);
  const navigate = useNavigate();

  // A token can still be sitting in the store but past expiresAtUtc — that's distinct
  // from never having signed in at all, and the login page should say so. The redirect
  // below purges the stale token via logout(), which clears `token`/`expiresAtUtc` and
  // would otherwise flip this flag back to false on the very next render — so latch the
  // decision (and the `state` object identity, to avoid re-firing <Navigate>'s effect)
  // in a ref instead of recomputing it from the now-cleared store.
  const hasExpiredToken = !isAuthenticated && !!token && !!expiresAtUtc;
  const expiredRedirectStateRef = useRef<{ reason: 'expired' } | undefined>(undefined);
  if (hasExpiredToken && !expiredRedirectStateRef.current) {
    expiredRedirectStateRef.current = { reason: 'expired' };
  }

  useEffect(() => {
    if (hasExpiredToken) {
      logout();
    }
  }, [hasExpiredToken, logout]);

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={expiredRedirectStateRef.current} />;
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
            <NavLink to="/admin/recipes" className={navLinkClassName}>
              Recipes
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
