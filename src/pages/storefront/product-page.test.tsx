import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, vi } from 'vitest';
import { ApiError } from '../../api/client';
import { getProduct } from '../../api/products';
import type { ProductDto } from '../../api/types';
import { useCartStore } from '../../stores/cart';
import { ProductPage } from './product-page';

vi.mock('../../api/products');

const mockGetProduct = vi.mocked(getProduct);

const product: ProductDto = {
  slug: 'classic-chip',
  name: 'Classic Chip',
  description: 'A classic chocolate chip cookie.',
  priceCentavos: 28000,
  isAvailable: true,
  images: [{ url: '/images/classic-chip.jpg' }],
};

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-probe">{location.pathname}</div>;
}

function renderProductPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/products/classic-chip']}>
        <Routes>
          <Route path="/products/:slug" element={<ProductPage />} />
          <Route path="/cart" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  act(() => useCartStore.getState().clear());
});

it('renders the product name, price, and description once fetched', async () => {
  mockGetProduct.mockResolvedValue(product);

  renderProductPage();

  await waitFor(() => expect(screen.getByText('Classic Chip')).toBeInTheDocument());
  expect(screen.getByText('₱280.00')).toBeInTheDocument();
  expect(screen.getByText('A classic chocolate chip cookie.')).toBeInTheDocument();
  expect(mockGetProduct).toHaveBeenCalledWith('classic-chip');
});

it('updates the add-to-cart button total as the stepper changes', async () => {
  mockGetProduct.mockResolvedValue(product);

  renderProductPage();

  const addButton = await screen.findByRole('button', { name: /add to cart/i });
  expect(addButton).toHaveTextContent('₱280.00');

  await userEvent.click(screen.getByRole('button', { name: /increase quantity/i }));

  expect(addButton).toHaveTextContent('₱560.00');
});

it('adds the item and quantity to the cart store and navigates to /cart', async () => {
  mockGetProduct.mockResolvedValue(product);

  renderProductPage();

  await userEvent.click(await screen.findByRole('button', { name: /increase quantity/i }));
  await userEvent.click(screen.getByRole('button', { name: /add to cart/i }));

  const { items } = useCartStore.getState();
  expect(items).toEqual([
    { slug: 'classic-chip', name: 'Classic Chip', priceCentavos: 28000, quantity: 2 },
  ]);
  await waitFor(() => expect(screen.getByTestId('location-probe')).toHaveTextContent('/cart'));
});

it('renders a disabled sold-out button when the product is unavailable', async () => {
  mockGetProduct.mockResolvedValue({ ...product, isAvailable: false });

  renderProductPage();

  const soldOutButton = await screen.findByRole('button', { name: /sold out this week/i });
  expect(soldOutButton).toBeDisabled();
  expect(screen.queryByRole('group', { name: /quantity/i })).not.toBeInTheDocument();
});

it('shows a not-found message and a way back to the menu on a 404', async () => {
  mockGetProduct.mockRejectedValue(new ApiError(404, 'Product not found'));

  renderProductPage();

  await waitFor(() =>
    expect(screen.getByText(/this bake isn't on the menu/i)).toBeInTheDocument(),
  );
  expect(screen.getByRole('button', { name: /back to menu/i })).toBeInTheDocument();
});
