import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  createProduct,
  deleteProduct,
  deleteProductImage,
  getAdminProducts,
  updateProduct,
  uploadProductImage,
} from '../../api/admin';
import type { AdminProductDto } from '../../api/admin-types';
import { AdminProductsPage } from './admin-products-page';

vi.mock('../../api/admin');

const mockGetAdminProducts = vi.mocked(getAdminProducts);
const mockCreateProduct = vi.mocked(createProduct);
const mockUpdateProduct = vi.mocked(updateProduct);
const mockDeleteProduct = vi.mocked(deleteProduct);
const mockUploadProductImage = vi.mocked(uploadProductImage);
const mockDeleteProductImage = vi.mocked(deleteProductImage);

const ubeCrinkles: AdminProductDto = {
  id: 1,
  slug: 'ube-crinkles',
  name: 'Ube Crinkles',
  description: 'Soft ube cookies.',
  priceCentavos: 28000,
  isAvailable: true,
  sortOrder: 0,
  createdAt: '2026-07-01T00:00:00Z',
  updatedAt: '2026-07-01T00:00:00Z',
  images: [{ id: 1, url: '/images/ube.jpg', sortOrder: 0 }],
};

const chocoChip: AdminProductDto = {
  id: 2,
  slug: 'choco-chip',
  name: 'Choco Chip',
  description: 'Classic cookie.',
  priceCentavos: 25000,
  isAvailable: false,
  sortOrder: 1,
  createdAt: '2026-07-01T00:00:00Z',
  updatedAt: '2026-07-01T00:00:00Z',
  images: [],
};

function renderProductsPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AdminProductsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => vi.resetAllMocks());

it('shows a loading state while products are fetching', () => {
  mockGetAdminProducts.mockReturnValue(new Promise(() => {}));

  renderProductsPage();

  expect(screen.getByText(/loading/i)).toBeInTheDocument();
});

it('renders the fetched products with name, price and thumbnail', async () => {
  mockGetAdminProducts.mockResolvedValue([ubeCrinkles, chocoChip]);

  renderProductsPage();

  await waitFor(() => expect(screen.getByText('Ube Crinkles')).toBeInTheDocument());
  expect(screen.getByText('₱280.00')).toBeInTheDocument();
  expect(screen.getByText('Choco Chip')).toBeInTheDocument();
  expect(screen.getByText('₱250.00')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Ube Crinkles' })).toHaveAttribute(
    'src',
    '/images/ube.jpg',
  );
});

it('shows the empty state when there are no products', async () => {
  mockGetAdminProducts.mockResolvedValue([]);

  renderProductsPage();

  expect(await screen.findByText(/no products/i)).toBeInTheDocument();
});

it('opens the add-product modal from the header button', async () => {
  mockGetAdminProducts.mockResolvedValue([]);

  renderProductsPage();

  await screen.findByText(/no products/i);
  await userEvent.click(screen.getByRole('button', { name: /add product/i }));

  expect(screen.getByRole('dialog', { name: 'Add product' })).toBeInTheDocument();
});

it('opens the edit modal pre-filled when a row edit button is clicked', async () => {
  mockGetAdminProducts.mockResolvedValue([ubeCrinkles]);

  renderProductsPage();

  await screen.findByText('Ube Crinkles');
  await userEvent.click(screen.getByRole('button', { name: /edit ube crinkles/i }));

  const dialog = screen.getByRole('dialog', { name: 'Edit product' });
  expect(dialog).toBeInTheDocument();
  expect(screen.getByLabelText(/name/i)).toHaveValue('Ube Crinkles');
});

it('toggles availability by calling updateProduct with isAvailable flipped', async () => {
  mockGetAdminProducts.mockResolvedValue([ubeCrinkles]);
  mockUpdateProduct.mockResolvedValue({ ...ubeCrinkles, isAvailable: false });

  renderProductsPage();

  await screen.findByText('Ube Crinkles');
  await userEvent.click(screen.getByRole('button', { name: /mark unavailable/i }));

  await waitFor(() =>
    expect(mockUpdateProduct).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        name: 'Ube Crinkles',
        slug: 'ube-crinkles',
        priceCentavos: 28000,
        isAvailable: false,
        sortOrder: 0,
      }),
    ),
  );
});

it('invalidates and refetches products after adding one', async () => {
  mockGetAdminProducts.mockResolvedValueOnce([]);
  mockCreateProduct.mockResolvedValue({ ...chocoChip });
  mockGetAdminProducts.mockResolvedValueOnce([chocoChip]);

  renderProductsPage();

  await screen.findByText(/no products/i);
  await userEvent.click(screen.getByRole('button', { name: /add product/i }));

  await userEvent.type(screen.getByLabelText(/name/i), 'Choco Chip');
  await userEvent.tab();
  await userEvent.type(screen.getByLabelText(/price/i), '250');
  const dialog = screen.getByRole('dialog', { name: 'Add product' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add product' }));

  await waitFor(() => expect(mockCreateProduct).toHaveBeenCalledOnce());
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  await waitFor(() => expect(mockGetAdminProducts).toHaveBeenCalledTimes(2));
});

it('invalidates and refetches products after deleting one from the edit modal', async () => {
  mockGetAdminProducts.mockResolvedValueOnce([ubeCrinkles]);
  mockDeleteProduct.mockResolvedValue(undefined);
  mockGetAdminProducts.mockResolvedValueOnce([]);

  renderProductsPage();

  await screen.findByText('Ube Crinkles');
  await userEvent.click(screen.getByRole('button', { name: /edit ube crinkles/i }));
  await userEvent.click(screen.getByRole('button', { name: /delete product/i }));
  await userEvent.click(screen.getByRole('button', { name: /yes, delete/i }));

  await waitFor(() => expect(mockDeleteProduct).toHaveBeenCalledWith(1));
  await waitFor(() => expect(mockGetAdminProducts).toHaveBeenCalledTimes(2));
});

it('uploads a product image from the edit modal and invalidates the products query', async () => {
  mockGetAdminProducts.mockResolvedValueOnce([ubeCrinkles]);
  mockUploadProductImage.mockResolvedValue({ id: 9, url: '/images/new.jpg', sortOrder: 1 });
  mockGetAdminProducts.mockResolvedValueOnce([
    { ...ubeCrinkles, images: [...ubeCrinkles.images, { id: 9, url: '/images/new.jpg', sortOrder: 1 }] },
  ]);

  renderProductsPage();

  await screen.findByText('Ube Crinkles');
  await userEvent.click(screen.getByRole('button', { name: /edit ube crinkles/i }));

  const file = new File(['x'], 'photo.png', { type: 'image/png' });
  await userEvent.upload(screen.getByLabelText(/add photo/i), file);

  await waitFor(() => expect(mockUploadProductImage).toHaveBeenCalledWith(1, file));
  await waitFor(() => expect(mockGetAdminProducts).toHaveBeenCalledTimes(2));
});

it('deletes a product image from the edit modal and invalidates the products query', async () => {
  mockGetAdminProducts.mockResolvedValueOnce([ubeCrinkles]);
  mockDeleteProductImage.mockResolvedValue(undefined);
  mockGetAdminProducts.mockResolvedValueOnce([{ ...ubeCrinkles, images: [] }]);

  renderProductsPage();

  await screen.findByText('Ube Crinkles');
  await userEvent.click(screen.getByRole('button', { name: /edit ube crinkles/i }));
  await userEvent.click(screen.getByRole('button', { name: /delete photo/i }));
  await userEvent.click(screen.getByRole('button', { name: /^yes$/i }));

  await waitFor(() => expect(mockDeleteProductImage).toHaveBeenCalledWith(1, 1));
  await waitFor(() => expect(mockGetAdminProducts).toHaveBeenCalledTimes(2));
});

it('refreshes the open edit modal photo grid from fresh query data after an upload, not a stale snapshot', async () => {
  mockGetAdminProducts.mockResolvedValueOnce([ubeCrinkles]);
  mockUploadProductImage.mockResolvedValue({ id: 9, url: '/images/new.jpg', sortOrder: 1 });
  mockGetAdminProducts.mockResolvedValueOnce([
    { ...ubeCrinkles, images: [...ubeCrinkles.images, { id: 9, url: '/images/new.jpg', sortOrder: 1 }] },
  ]);

  renderProductsPage();

  await screen.findByText('Ube Crinkles');
  await userEvent.click(screen.getByRole('button', { name: /edit ube crinkles/i }));

  expect(screen.getAllByRole('img', { name: /product photo/i })).toHaveLength(1);

  const file = new File(['x'], 'photo.png', { type: 'image/png' });
  await userEvent.upload(screen.getByLabelText(/add photo/i), file);

  await waitFor(() =>
    expect(screen.getAllByRole('img', { name: /product photo/i })).toHaveLength(2),
  );
});
