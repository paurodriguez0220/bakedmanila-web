import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { createRecipe, getAdminProducts, getAdminRecipes } from '../../api/admin';
import type { AdminProductDto, AdminRecipeListItem } from '../../api/admin-types';
import { AdminRecipesPage } from './admin-recipes-page';

vi.mock('../../api/admin');

const mockGetAdminRecipes = vi.mocked(getAdminRecipes);
const mockGetAdminProducts = vi.mocked(getAdminProducts);
const mockCreateRecipe = vi.mocked(createRecipe);

const chocolateChip: AdminRecipeListItem = {
  id: 7,
  name: 'Chocolate Chip',
  yieldPerBatch: 8,
  ingredientCount: 5,
  productId: 3,
  productName: 'Choc Chip Cookies',
};

const bananaBread: AdminRecipeListItem = {
  id: 8,
  name: 'Banana Bread',
  yieldPerBatch: 2,
  ingredientCount: 7,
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

function renderRecipesPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AdminRecipesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  mockGetAdminProducts.mockResolvedValue([ubeCrinkles]);
});

it('shows a loading state while recipes are fetching', () => {
  mockGetAdminRecipes.mockReturnValue(new Promise(() => {}));

  renderRecipesPage();

  expect(screen.getByText(/loading/i)).toBeInTheDocument();
});

it('lists recipes with yield per batch', async () => {
  mockGetAdminRecipes.mockResolvedValue([chocolateChip, bananaBread]);

  renderRecipesPage();

  expect(await screen.findByText('Chocolate Chip')).toBeInTheDocument();
  expect(screen.getByText(/8 per batch/i)).toBeInTheDocument();
  expect(screen.getByText('Banana Bread')).toBeInTheDocument();
  expect(screen.getByText(/linked to: choc chip cookies/i)).toBeInTheDocument();
});

it('links each recipe to its detail page', async () => {
  mockGetAdminRecipes.mockResolvedValue([chocolateChip, bananaBread]);

  renderRecipesPage();

  const link = await screen.findByRole('link', { name: /chocolate chip/i });
  expect(link).toHaveAttribute('href', '/admin/recipes/7');
});

it('shows the empty state when there are no recipes', async () => {
  mockGetAdminRecipes.mockResolvedValue([]);

  renderRecipesPage();

  expect(await screen.findByText(/no recipes yet/i)).toBeInTheDocument();
});

it('opens the add-recipe modal from the header button', async () => {
  mockGetAdminRecipes.mockResolvedValue([]);

  renderRecipesPage();

  await screen.findByText(/no recipes yet/i);
  await userEvent.click(screen.getByRole('button', { name: 'Add recipe' }));

  expect(screen.getByRole('dialog', { name: 'Add recipe' })).toBeInTheDocument();
});

it('invalidates and refetches recipes after adding one', async () => {
  mockGetAdminRecipes.mockResolvedValueOnce([]);
  mockCreateRecipe.mockResolvedValue({
    id: 9,
    name: 'Banana Bread',
    yieldPerBatch: 2,
    ingredients: [{ id: 1, name: 'Banana', quantity: 3, sortOrder: 0 }],
    createdAt: '2026-07-01T00:00:00Z',
    updatedAt: '2026-07-01T00:00:00Z',
  });
  mockGetAdminRecipes.mockResolvedValueOnce([bananaBread]);

  renderRecipesPage();

  await screen.findByText(/no recipes yet/i);
  await userEvent.click(screen.getByRole('button', { name: 'Add recipe' }));

  const dialog = screen.getByRole('dialog', { name: 'Add recipe' });
  await userEvent.type(within(dialog).getByLabelText('Name'), 'Banana Bread');
  await userEvent.type(within(dialog).getByLabelText(/pieces per batch/i), '2');
  await userEvent.type(within(dialog).getByLabelText(/ingredient name 1/i), 'Banana');
  await userEvent.type(within(dialog).getByLabelText(/quantity 1/i), '3');

  await userEvent.click(within(dialog).getByRole('button', { name: 'Add recipe' }));

  await waitFor(() => expect(mockCreateRecipe).toHaveBeenCalledOnce());
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await waitFor(() => expect(mockGetAdminRecipes).toHaveBeenCalledTimes(2));
});
