import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useState } from 'react';
import { Link } from 'react-router';
import { createRecipe, getAdminProducts, getAdminRecipes } from '../../api/admin';
import type { SaveRecipeRequest } from '../../api/admin-types';
import { ApiError } from '../../api/client';
import { Button } from '../../components/button/button';
import { PageState } from '../../components/page-state/page-state';
import { RecipeFormModal } from '../../components/recipe-form-modal/recipe-form-modal';

const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const EMPTY_MESSAGE = 'No recipes yet — add your first one!';
export const RECIPES_QUERY_KEY = ['admin', 'recipes'] as const;
const PRODUCTS_QUERY_KEY = ['admin', 'products'] as const;

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.detail ?? error.title;
  }
  return GENERIC_ERROR_MESSAGE;
}

export function AdminRecipesPage(): ReactElement {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const {
    data: recipes,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({ queryKey: RECIPES_QUERY_KEY, queryFn: getAdminRecipes });

  const { data: products } = useQuery({
    queryKey: PRODUCTS_QUERY_KEY,
    queryFn: getAdminProducts,
  });

  const createMutation = useMutation({
    mutationFn: (request: SaveRecipeRequest) => createRecipe(request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: RECIPES_QUERY_KEY }),
  });

  async function handleAddSave(values: SaveRecipeRequest): Promise<void> {
    await createMutation.mutateAsync(values);
  }

  const productOptions = (products ?? []).map((product) => ({
    id: product.id,
    name: product.name,
  }));

  return (
    <main className="px-6 py-12">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl text-ink">Recipes</h1>
        <Button onClick={() => setIsAddModalOpen(true)}>Add recipe</Button>
      </div>

      <div className="mt-6">
        {isPending ? <PageState variant="loading" /> : null}
        {isError ? (
          <PageState variant="error" message={errorMessage(error)} onRetry={() => refetch()} />
        ) : null}
        {!isPending && !isError && recipes.length === 0 ? (
          <PageState variant="empty" message={EMPTY_MESSAGE} />
        ) : null}
        {!isPending && !isError && recipes.length > 0 ? (
          <div className="flex flex-col gap-3">
            {recipes.map((recipe) => (
              <Link
                key={recipe.id}
                to={`/admin/recipes/${recipe.id}`}
                className="flex items-center justify-between gap-4 rounded-2xl bg-surface p-4 shadow-[0_2px_10px_rgba(20,18,16,0.07)]"
              >
                <div className="flex flex-col">
                  <span className="font-medium text-ink">{recipe.name}</span>
                  <span className="text-sm text-taupe">
                    {recipe.yieldPerBatch} per batch · {recipe.ingredientCount} ingredients
                  </span>
                  {recipe.productName ? (
                    <span className="text-xs text-taupe">Linked to: {recipe.productName}</span>
                  ) : null}
                </div>
                <span aria-hidden className="text-taupe">
                  ›
                </span>
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      {isAddModalOpen ? (
        <RecipeFormModal
          productOptions={productOptions}
          onSave={handleAddSave}
          onClose={() => setIsAddModalOpen(false)}
        />
      ) : null}
    </main>
  );
}
