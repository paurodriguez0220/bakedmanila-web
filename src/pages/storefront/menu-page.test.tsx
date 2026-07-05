import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, vi } from 'vitest';
import { getProducts } from '../../api/products';
import type { ProductDto } from '../../api/types';
import { MenuPage } from './menu-page';

vi.mock('../../api/products');

const mockGetProducts = vi.mocked(getProducts);

const products: ProductDto[] = [
  {
    slug: 'classic-chip',
    name: 'Classic Chip',
    description: 'A classic chocolate chip cookie.',
    priceCentavos: 28000,
    isAvailable: true,
    images: [{ url: '/images/classic-chip.jpg' }],
  },
  {
    slug: 'double-choc',
    name: 'Double Choc',
    description: 'Extra chocolatey.',
    priceCentavos: 32000,
    isAvailable: true,
    images: [{ url: '/images/double-choc.jpg' }],
  },
];

function renderMenuPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <MenuPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => vi.resetAllMocks());

it('shows a loading state while products are fetching', () => {
  mockGetProducts.mockReturnValue(new Promise(() => {}));

  renderMenuPage();

  expect(screen.getByText(/loading/i)).toBeInTheDocument();
});

it('renders the products once fetched', async () => {
  mockGetProducts.mockResolvedValue(products);

  renderMenuPage();

  await waitFor(() => expect(screen.getByText('Classic Chip')).toBeInTheDocument());
  expect(screen.getByText('Double Choc')).toBeInTheDocument();
});

it('shows the empty state when there are no products', async () => {
  mockGetProducts.mockResolvedValue([]);

  renderMenuPage();

  await waitFor(() =>
    expect(screen.getByText(/nothing in the oven right now/i)).toBeInTheDocument(),
  );
});

it('shows an error state with a retry button that refetches on click', async () => {
  mockGetProducts.mockRejectedValueOnce(new Error('network error'));
  mockGetProducts.mockResolvedValueOnce(products);

  renderMenuPage();

  const retryButton = await screen.findByRole('button', { name: /retry/i });
  await userEvent.click(retryButton);

  await waitFor(() => expect(screen.getByText('Classic Chip')).toBeInTheDocument());
  expect(mockGetProducts).toHaveBeenCalledTimes(2);
});

it('renders the eyebrow and heading', () => {
  mockGetProducts.mockReturnValue(new Promise(() => {}));

  renderMenuPage();

  expect(screen.getByText("THIS WEEK'S MENU")).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'Baked in small batches, gone by Sunday',
  );
});
