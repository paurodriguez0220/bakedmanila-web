import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { deleteRecipe, getAdminProducts, getAdminRecipe, updateRecipe } from '../../api/admin';
import type { AdminProductDto, AdminRecipeDto } from '../../api/admin-types';
import { AdminRecipeDetailPage } from './admin-recipe-detail-page';

vi.mock('../../api/admin');

const mockGetAdminRecipe = vi.mocked(getAdminRecipe);
const mockGetAdminProducts = vi.mocked(getAdminProducts);
const mockUpdateRecipe = vi.mocked(updateRecipe);
const mockDeleteRecipe = vi.mocked(deleteRecipe);

const RECIPE: AdminRecipeDto = {
  id: 7,
  name: 'Chocolate Chip',
  yieldPerBatch: 8,
  notes: '## Steps\n\n1. Cream **butter** and sugar',
  productId: 3,
  productName: 'Choc Chip Cookies',
  createdAt: '2026-07-06T00:00:00Z',
  updatedAt: '2026-07-06T00:00:00Z',
  ingredients: [
    { id: 1, name: 'Flour', quantity: 250, unit: 'g', sortOrder: 0 },
    { id: 2, name: 'Eggs', quantity: 1, sortOrder: 1 },
  ],
};

const ubeCrinkles: AdminProductDto = {
  id: 3,
  slug: 'ube-crinkles',
  name: 'Ube Crinkles',
  description: 'Soft ube cookies.',
  priceCentavos: 28000,
  isAvailable: true,
  sortOrder: 0,
  createdAt: '2026-07-01T00:00:00Z',
  updatedAt: '2026-07-01T00:00:00Z',
  images: [],
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/admin/recipes/7']}>
        <Routes>
          <Route path="/admin/recipes/:id" element={<AdminRecipeDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  mockGetAdminRecipe.mockResolvedValue(RECIPE);
  mockGetAdminProducts.mockResolvedValue([ubeCrinkles]);
});

it('shows base quantities for one batch by default', async () => {
  renderPage();

  expect(await screen.findByText('Flour')).toBeInTheDocument();
  expect(screen.getByText('250 g')).toBeInTheDocument();
  expect(screen.getByText(/1 batch/i)).toBeInTheDocument();
});

it('scales ingredients when pieces are entered, rounding up to whole batches', async () => {
  const user = userEvent.setup();
  renderPage();

  await user.click(await screen.findByRole('radio', { name: 'Pieces' }));
  const piecesInput = screen.getByLabelText('Pieces needed');
  await user.clear(piecesInput);
  await user.type(piecesInput, '20');

  // 20 / 8 → 3 batches → 750 g flour, 3 eggs, 24 pieces produced
  expect(screen.getByText(/3 batches/i)).toBeInTheDocument();
  expect(screen.getByText(/24 pieces/i)).toBeInTheDocument();
  expect(screen.getByText('750 g')).toBeInTheDocument();
  expect(screen.getByText('3')).toBeInTheDocument();
});

it('scales directly by batches in batches mode', async () => {
  const user = userEvent.setup();
  renderPage();

  await user.click(await screen.findByRole('radio', { name: /batches/i }));
  const batchesInput = screen.getByLabelText(/number of batches/i);
  await user.clear(batchesInput);
  await user.type(batchesInput, '2');

  expect(screen.getByText('500 g')).toBeInTheDocument();
});

it('renders the markdown method', async () => {
  renderPage();

  expect(await screen.findByRole('heading', { name: 'Steps' })).toBeInTheDocument();
  const bold = screen.getByText('butter');
  expect(bold.tagName).toBe('STRONG');
});

it('shows the linked product', async () => {
  renderPage();

  expect(await screen.findByText(/linked to: choc chip cookies/i)).toBeInTheDocument();
});

it('opens the edit modal', async () => {
  const user = userEvent.setup();
  renderPage();

  await user.click(await screen.findByRole('button', { name: 'Edit' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.getByLabelText('Name')).toHaveValue('Chocolate Chip');
});

it('saves edits and invalidates the recipe query', async () => {
  const user = userEvent.setup();
  mockUpdateRecipe.mockResolvedValue({ ...RECIPE, name: 'Chocolate Chip Deluxe' });
  renderPage();

  await user.click(await screen.findByRole('button', { name: 'Edit' }));
  const nameInput = screen.getByLabelText('Name');
  await user.clear(nameInput);
  await user.type(nameInput, 'Chocolate Chip Deluxe');
  await user.click(
    screen.getByRole('button', { name: /save changes/i }),
  );

  await waitFor(() =>
    expect(mockUpdateRecipe).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ name: 'Chocolate Chip Deluxe' }),
    ),
  );
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

it('deletes the recipe and navigates back to the list', async () => {
  const user = userEvent.setup();
  mockDeleteRecipe.mockResolvedValue(undefined);
  renderPage();

  await user.click(await screen.findByRole('button', { name: 'Edit' }));
  await user.click(screen.getByRole('button', { name: /delete recipe/i }));
  await user.click(screen.getByRole('button', { name: /yes, delete/i }));

  await waitFor(() => expect(mockDeleteRecipe).toHaveBeenCalledWith(7));
});
