import type { ReactElement } from 'react';
import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { PageState } from './components/page-state/page-state';
import { RouteError } from './components/route-error/route-error';
import { Layout } from './pages/layout';
import { NotFoundPage } from './pages/not-found-page';
import { CartPage } from './pages/storefront/cart-page';
import { CheckoutPage } from './pages/storefront/checkout-page';
import { MenuPage } from './pages/storefront/menu-page';
import { OrderLookupPage } from './pages/storefront/order-lookup-page';
import { OrderPlacedPage } from './pages/storefront/order-placed-page';
import { ProductPage } from './pages/storefront/product-page';

const AdminLayout = lazy(() =>
  import('./pages/admin/admin-layout').then((m) => ({ default: m.AdminLayout })),
);
const AdminLoginPage = lazy(() =>
  import('./pages/admin/admin-login-page').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/admin-orders-page').then((m) => ({ default: m.AdminOrdersPage })),
);
const AdminProductsPage = lazy(() =>
  import('./pages/admin/admin-products-page').then((m) => ({ default: m.AdminProductsPage })),
);
const AdminRecipesPage = lazy(() =>
  import('./pages/admin/admin-recipes-page').then((m) => ({ default: m.AdminRecipesPage })),
);
const AdminRecipeDetailPage = lazy(() =>
  import('./pages/admin/admin-recipe-detail-page').then((m) => ({
    default: m.AdminRecipeDetailPage,
  })),
);

function withSuspense(element: ReactElement): ReactElement {
  return <Suspense fallback={<PageState variant="loading" />}>{element}</Suspense>;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <MenuPage /> },
      { path: 'products/:slug', element: <ProductPage /> },
      { path: 'cart', element: <CartPage /> },
      { path: 'checkout', element: <CheckoutPage /> },
      { path: 'order-placed', element: <OrderPlacedPage /> },
      { path: 'orders/lookup', element: <OrderLookupPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin/login',
    element: withSuspense(<AdminLoginPage />),
    errorElement: <RouteError />,
  },
  {
    path: '/admin',
    element: withSuspense(<AdminLayout />),
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="/admin/orders" replace /> },
      { path: 'orders', element: withSuspense(<AdminOrdersPage />) },
      { path: 'products', element: withSuspense(<AdminProductsPage />) },
      { path: 'recipes', element: withSuspense(<AdminRecipesPage />) },
      { path: 'recipes/:id', element: withSuspense(<AdminRecipeDetailPage />) },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
