import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { useCartStore } from '../../stores/cart';
import { SiteHeader } from './site-header';

beforeEach(() => act(() => useCartStore.getState().clear()));

it('renders the brand link to home', () => {
  render(
    <MemoryRouter>
      <SiteHeader />
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: /bakedmanila/i })).toHaveAttribute('href', '/');
});

it('renders the find my order link', () => {
  render(
    <MemoryRouter>
      <SiteHeader />
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: /find my order/i })).toHaveAttribute('href', '/orders/lookup');
});

it('hides the cart pill when the cart is empty', () => {
  render(
    <MemoryRouter>
      <SiteHeader />
    </MemoryRouter>,
  );

  expect(screen.queryByRole('link', { name: /cart/i })).not.toBeInTheDocument();
});

it('renders the cart link with the live count from the store', () => {
  act(() => {
    useCartStore.getState().addItem({ slug: 'classic-chip', name: 'Classic Chip', priceCentavos: 28000 }, 3);
  });

  render(
    <MemoryRouter>
      <SiteHeader />
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: /cart \(3\)/i })).toHaveAttribute('href', '/cart');
});
