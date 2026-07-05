import { createBrowserRouter } from 'react-router';
import { RouteError } from './components/route-error/route-error';
import { Layout } from './pages/layout';
import { NotFoundPage } from './pages/not-found-page';
import { CartPage } from './pages/storefront/cart-page';
import { CheckoutPage } from './pages/storefront/checkout-page';
import { MenuPage } from './pages/storefront/menu-page';
import { OrderLookupPage } from './pages/storefront/order-lookup-page';
import { OrderPlacedPage } from './pages/storefront/order-placed-page';
import { ProductPage } from './pages/storefront/product-page';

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
]);
