import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useState } from 'react';
import Markdown from 'react-markdown';
import { Link, useNavigate, useParams } from 'react-router';
import { deleteRecipe, getAdminProducts, getAdminRecipe, updateRecipe } from '../../api/admin';
import type { AdminRecipeDto, SaveRecipeRequest } from '../../api/admin-types';
import { ApiError } from '../../api/client';
import { Button } from '../../components/button/button';
import { PageState } from '../../components/page-state/page-state';
import type { RecipeFormInitialValues } from '../../components/recipe-form-modal/recipe-form-modal';
import { RecipeFormModal } from '../../components/recipe-form-modal/recipe-form-modal';
import { batchesNeeded, formatQuantity } from '../../lib/batch-calculator';
import { RECIPES_QUERY_KEY } from './admin-recipes-page';

const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const PRODUCTS_QUERY_KEY = ['admin', 'products'] as const;
const MARKDOWN_CLASS =
  '[&_h1]:font-display [&_h1]:text-2xl [&_h1]:mt-4 ' +
  '[&_h2]:font-display [&_h2]:text-xl [&_h2]:mt-4 ' +
  '[&_h3]:font-display [&_h3]:text-lg [&_h3]:mt-3 ' +
  '[&_p]:mt-2 [&_ol]:mt-2 [&_ol]:list-decimal [&_ol]:pl-5 ' +
  '[&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_strong]:font-semibold';

type CalculatorMode = 'pieces' | 'batches';

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.detail ?? error.title;
  }
  return GENERIC_ERROR_MESSAGE;
}

function toInitialValues(recipe: AdminRecipeDto): RecipeFormInitialValues {
  return {
    id: recipe.id,
    name: recipe.name,
    yieldPerBatch: recipe.yieldPerBatch,
    notes: recipe.notes,
    productId: recipe.productId,
    ingredients: recipe.ingredients.map((ingredient) => ({
      name: ingredient.name,
      quantity: ingredient.quantity,
      unit: ingredient.unit,
    })),
  };
}

export function AdminRecipeDetailPage(): ReactElement {
  const { id } = useParams();
  const recipeId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<CalculatorMode>('batches');
  const [amount, setAmount] = useState('1');
  const [isEditing, setIsEditing] = useState(false);

  const {
    data: recipe,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: [...RECIPES_QUERY_KEY, recipeId],
    queryFn: () => getAdminRecipe(recipeId),
    enabled: Number.isInteger(recipeId),
  });

  const { data: products } = useQuery({
    queryKey: PRODUCTS_QUERY_KEY,
    queryFn: getAdminProducts,
  });

  const updateMutation = useMutation({
    mutationFn: (request: SaveRecipeRequest) => updateRecipe(recipeId, request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: RECIPES_QUERY_KEY }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteRecipe(recipeId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: RECIPES_QUERY_KEY }),
  });

  if (!Number.isInteger(recipeId)) {
    return <PageState variant="error" message="Recipe not found" />;
  }
  if (isPending) {
    return <PageState variant="loading" />;
  }
  if (isError) {
    return <PageState variant="error" message={errorMessage(error)} onRetry={() => refetch()} />;
  }

  const parsedAmount = Number(amount);
  const safeAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 0;
  const batches =
    mode === 'pieces' ? batchesNeeded(safeAmount, recipe.yieldPerBatch) : Math.ceil(safeAmount);
  const piecesProduced = batches * recipe.yieldPerBatch;

  async function handleEditSave(values: SaveRecipeRequest): Promise<void> {
    await updateMutation.mutateAsync(values);
  }

  async function handleDelete(): Promise<void> {
    await deleteMutation.mutateAsync();
    navigate('/admin/recipes');
  }

  const productOptions = (products ?? []).map((product) => ({
    id: product.id,
    name: product.name,
  }));

  return (
    <main className="px-6 py-12">
      <Link to="/admin/recipes" className="text-sm text-taupe">
        ‹ All recipes
      </Link>

      <div className="mt-2 flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl text-ink">{recipe.name}</h1>
        <Button variant="outline" onClick={() => setIsEditing(true)}>
          Edit
        </Button>
      </div>
      <p className="text-sm text-taupe">
        {recipe.yieldPerBatch} pieces per batch
        {recipe.productName ? ` · Linked to: ${recipe.productName}` : ''}
      </p>

      <section aria-label="Batch calculator" className="mt-6 rounded-2xl bg-surface p-4">
        <fieldset className="flex items-center gap-4">
          <legend className="sr-only">Calculate by</legend>
          <label className="flex items-center gap-1 text-sm text-ink">
            <input
              type="radio"
              name="calculator-mode"
              value="batches"
              checked={mode === 'batches'}
              onChange={() => setMode('batches')}
            />
            Batches
          </label>
          <label className="flex items-center gap-1 text-sm text-ink">
            <input
              type="radio"
              name="calculator-mode"
              value="pieces"
              checked={mode === 'pieces'}
              onChange={() => setMode('pieces')}
            />
            Pieces
          </label>
        </fieldset>

        <div className="mt-3 flex items-center gap-3">
          <label htmlFor="calculator-amount" className="text-sm text-ink">
            {mode === 'pieces' ? 'Pieces needed' : 'Number of batches'}
          </label>
          <input
            id="calculator-amount"
            type="number"
            min={0}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="w-24 rounded-xl border border-taupe/40 bg-cream px-3 py-2 text-ink"
          />
        </div>

        <p className="mt-3 font-medium text-ink">
          {batches === 1 ? '1 batch' : `${batches} batches`} → {piecesProduced} pieces
        </p>
      </section>

      <section aria-label="Ingredients" className="mt-6">
        <h2 className="font-display text-xl text-ink">Ingredients</h2>
        <ul className="mt-2 flex flex-col gap-1">
          {recipe.ingredients.map((ingredient) => (
            <li
              key={ingredient.id}
              className="flex items-center justify-between rounded-xl bg-surface px-4 py-2"
            >
              <span className="text-ink">{ingredient.name}</span>
              <span className="text-taupe">
                {formatQuantity(ingredient.quantity * batches)}
                {ingredient.unit ? ` ${ingredient.unit}` : ''}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {recipe.notes ? (
        <section aria-label="Method" className={`mt-6 ${MARKDOWN_CLASS} text-ink`}>
          <Markdown>{recipe.notes}</Markdown>
        </section>
      ) : null}

      {isEditing ? (
        <RecipeFormModal
          productOptions={productOptions}
          initialValues={toInitialValues(recipe)}
          onSave={handleEditSave}
          onDelete={handleDelete}
          onClose={() => setIsEditing(false)}
        />
      ) : null}
    </main>
  );
}
