# Admin Recipes Web Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admin Recipes tab — list page, create/edit modal with dynamic ingredient rows and optional product link, detail page with whole-batch scaling calculator and markdown-rendered method — per the spec at `bakedmanila-api/docs/superpowers/specs/2026-07-06-admin-recipes-design.md`.

**Architecture:** Mirrors the existing admin products feature exactly: typed API functions in `src/api/admin.ts` + `admin-types.ts`, zod schema in `src/lib`, pure calculator functions in `src/lib`, dual-mode form modal component, lazy-loaded pages under `src/pages/admin`, TanStack Query with invalidation.

**Tech Stack:** React 19, Vite, TypeScript, Tailwind v4, react-router v8, TanStack Query, RHF + zod (`useFieldArray` for ingredient rows), `react-markdown` (new dependency), Vitest + Testing Library, Storybook 10.

## Global Constraints

- Work on a new branch `feat/admin-recipes` off `main` in `C:\Users\paulo.rodriguez\Paulo\bakedmanila-web`.
- **The API contract comes from the API PR** (bakedmanila-api branch `feat/admin-recipes`). Wire shapes are listed in Task 1 — do not improvise fields.
- Components live in `src/components/<kebab-name>/<kebab-name>.tsx` with co-located `.test.tsx` and `.stories.tsx`.
- Functions have explicit return types (`ReactElement`, `void`, etc.) matching existing code style.
- Run tests with `npm test` (Vitest, single run) and build with `npm run build` from the repo root. Full suite must stay green (169 tests before this work).
- `react-markdown` is the only new dependency (no remark plugins — CommonMark already covers headings, bold, and lists; raw HTML is not rendered by default, so no sanitizer is needed).
- Commit messages via multiple `-m` flags.

---

### Task 1: Recipe types, API functions, contract tests

**Files:**
- Modify: `src/api/admin-types.ts` (append after `SaveProductRequest`)
- Modify: `src/api/admin.ts` (append after `deleteProductImage`)
- Modify: `src/api/admin.test.ts` (append contract tests at the end)

**Interfaces:**
- Consumes: existing `authFetch<T>` helper in `admin.ts`.
- Produces (used by all later tasks):
  - Types `RecipeIngredientDto`, `AdminRecipeListItem`, `AdminRecipeDto`, `SaveRecipeIngredient`, `SaveRecipeRequest`.
  - Functions `getAdminRecipes(): Promise<AdminRecipeListItem[]>`, `getAdminRecipe(id: number): Promise<AdminRecipeDto>`, `createRecipe(request: SaveRecipeRequest): Promise<AdminRecipeDto>`, `updateRecipe(id: number, request: SaveRecipeRequest): Promise<AdminRecipeDto>`, `deleteRecipe(id: number): Promise<void>`.

- [ ] **Step 1: Write the failing contract tests**

Append to `src/api/admin.test.ts` (extend the existing import from `./admin` with the five new functions):

```ts
const RECIPE_DTO = {
  id: 7,
  name: 'Chocolate Chip',
  yieldPerBatch: 8,
  ingredients: [],
  createdAt: '2026-07-06T00:00:00Z',
  updatedAt: '2026-07-06T00:00:00Z',
};

it('sends GET to /api/admin/recipes when listing recipes', async () => {
  const fetchMock = mockFetchOnce(200, []);
  await getAdminRecipes();

  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe('/api/admin/recipes');
  expect(init.method ?? 'GET').toBe('GET');
});

it('sends GET to /api/admin/recipes/{id} when fetching one recipe', async () => {
  const fetchMock = mockFetchOnce(200, RECIPE_DTO);
  await getAdminRecipe(7);

  const [url] = fetchMock.mock.calls[0] as [string];
  expect(url).toBe('/api/admin/recipes/7');
});

it('sends POST to /api/admin/recipes with the full body when creating', async () => {
  const fetchMock = mockFetchOnce(201, RECIPE_DTO);
  await createRecipe({
    name: 'Chocolate Chip',
    yieldPerBatch: 8,
    notes: '## Steps',
    productId: 3,
    ingredients: [{ name: 'Flour', quantity: 250, unit: 'g' }],
  });

  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe('/api/admin/recipes');
  expect(init.method).toBe('POST');
  expect(JSON.parse(init.body as string)).toEqual({
    name: 'Chocolate Chip',
    yieldPerBatch: 8,
    notes: '## Steps',
    productId: 3,
    ingredients: [{ name: 'Flour', quantity: 250, unit: 'g' }],
  });
});

it('sends PUT to /api/admin/recipes/{id} when updating', async () => {
  const fetchMock = mockFetchOnce(200, RECIPE_DTO);
  await updateRecipe(7, {
    name: 'Chocolate Chip',
    yieldPerBatch: 8,
    ingredients: [{ name: 'Flour', quantity: 250, unit: 'g' }],
  });

  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe('/api/admin/recipes/7');
  expect(init.method).toBe('PUT');
});

it('sends DELETE to /api/admin/recipes/{id} when deleting', async () => {
  const fetchMock = mockFetchOnce(204, undefined);
  await deleteRecipe(7);

  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe('/api/admin/recipes/7');
  expect(init.method).toBe('DELETE');
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- src/api/admin.test.ts`
Expected: FAIL — `getAdminRecipes` is not exported.

- [ ] **Step 3: Add the types**

Append to `src/api/admin-types.ts`:

```ts
export interface RecipeIngredientDto {
  id: number;
  name: string;
  quantity: number;
  unit?: string;
  sortOrder: number;
}

export interface AdminRecipeListItem {
  id: number;
  name: string;
  yieldPerBatch: number;
  ingredientCount: number;
  productId?: number;
  productName?: string;
}

export interface AdminRecipeDto {
  id: number;
  name: string;
  yieldPerBatch: number;
  notes?: string;
  productId?: number;
  productName?: string;
  createdAt: string;
  updatedAt: string;
  ingredients: RecipeIngredientDto[];
}

export interface SaveRecipeIngredient {
  name: string;
  quantity: number;
  unit?: string;
}

export interface SaveRecipeRequest {
  name: string;
  yieldPerBatch: number;
  notes?: string;
  productId?: number;
  ingredients: SaveRecipeIngredient[];
}
```

- [ ] **Step 4: Add the API functions**

Append to `src/api/admin.ts` (and add `AdminRecipeDto`, `AdminRecipeListItem`, `SaveRecipeRequest` to the type import at the top):

```ts
export function getAdminRecipes(): Promise<AdminRecipeListItem[]> {
  return authFetch<AdminRecipeListItem[]>('/api/admin/recipes');
}

export function getAdminRecipe(id: number): Promise<AdminRecipeDto> {
  return authFetch<AdminRecipeDto>(`/api/admin/recipes/${id}`);
}

export function createRecipe(request: SaveRecipeRequest): Promise<AdminRecipeDto> {
  return authFetch<AdminRecipeDto>('/api/admin/recipes', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export function updateRecipe(id: number, request: SaveRecipeRequest): Promise<AdminRecipeDto> {
  return authFetch<AdminRecipeDto>(`/api/admin/recipes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(request),
  });
}

export function deleteRecipe(id: number): Promise<void> {
  return authFetch<void>(`/api/admin/recipes/${id}`, { method: 'DELETE' });
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npm test -- src/api/admin.test.ts`
Expected: all PASS (existing + 5 new).

- [ ] **Step 6: Commit**

```bash
git add src/api/admin-types.ts src/api/admin.ts src/api/admin.test.ts
git commit -m "feat(admin): recipe API functions with wire-contract tests"
```

---

### Task 2: Batch calculator and recipe schema (pure logic)

**Files:**
- Create: `src/lib/batch-calculator.ts`
- Create: `src/lib/batch-calculator.test.ts`
- Create: `src/lib/recipe-schema.ts`
- Create: `src/lib/recipe-schema.test.ts`

**Interfaces:**
- Consumes: `zod` only.
- Produces:
  - `batchesNeeded(pieces: number, yieldPerBatch: number): number` — ceil division.
  - `formatQuantity(quantity: number): string` — at most 2 decimals, trailing zeros trimmed.
  - `recipeSchema` (zod) and `RecipeSchema` type: `{ name, yieldPerBatch, notes?, productId?, ingredients: [{ name, quantity, unit? }] }`.

- [ ] **Step 1: Write the failing calculator tests**

Create `src/lib/batch-calculator.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { batchesNeeded, formatQuantity } from './batch-calculator';

describe('batchesNeeded', () => {
  it('rounds up when pieces do not divide evenly', () => {
    expect(batchesNeeded(20, 8)).toBe(3);
  });

  it('returns the exact quotient when pieces divide evenly', () => {
    expect(batchesNeeded(24, 8)).toBe(3);
  });

  it('needs one batch for fewer pieces than one yield', () => {
    expect(batchesNeeded(1, 8)).toBe(1);
  });

  it('returns zero batches for zero pieces', () => {
    expect(batchesNeeded(0, 8)).toBe(0);
  });
});

describe('formatQuantity', () => {
  it('drops trailing zeros', () => {
    expect(formatQuantity(750)).toBe('750');
    expect(formatQuantity(2.5)).toBe('2.5');
  });

  it('keeps two significant decimals', () => {
    expect(formatQuantity(1.25)).toBe('1.25');
  });

  it('rounds floating point artifacts from scaling', () => {
    expect(formatQuantity(0.1 * 3)).toBe('0.3');
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test -- src/lib/batch-calculator.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement the calculator**

Create `src/lib/batch-calculator.ts`:

```ts
export function batchesNeeded(pieces: number, yieldPerBatch: number): number {
  return Math.ceil(pieces / yieldPerBatch);
}

export function formatQuantity(quantity: number): string {
  return String(Number(quantity.toFixed(2)));
}
```

- [ ] **Step 4: Run to verify calculator tests pass**

Run: `npm test -- src/lib/batch-calculator.test.ts`
Expected: 7 PASS.

- [ ] **Step 5: Write the failing schema tests**

Create `src/lib/recipe-schema.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { recipeSchema } from './recipe-schema';

const VALID = {
  name: 'Chocolate Chip',
  yieldPerBatch: 8,
  ingredients: [{ name: 'Flour', quantity: 250, unit: 'g' }],
};

describe('recipeSchema', () => {
  it('accepts a valid recipe', () => {
    expect(recipeSchema.safeParse(VALID).success).toBe(true);
  });

  it('accepts a countable ingredient without a unit', () => {
    const result = recipeSchema.safeParse({
      ...VALID,
      ingredients: [{ name: 'Eggs', quantity: 3 }],
    });
    expect(result.success).toBe(true);
  });

  it('rejects an empty ingredient list', () => {
    expect(recipeSchema.safeParse({ ...VALID, ingredients: [] }).success).toBe(false);
  });

  it('rejects a zero yield', () => {
    expect(recipeSchema.safeParse({ ...VALID, yieldPerBatch: 0 }).success).toBe(false);
  });

  it('rejects a non-integer yield', () => {
    expect(recipeSchema.safeParse({ ...VALID, yieldPerBatch: 2.5 }).success).toBe(false);
  });

  it('rejects a zero ingredient quantity', () => {
    const result = recipeSchema.safeParse({
      ...VALID,
      ingredients: [{ name: 'Flour', quantity: 0 }],
    });
    expect(result.success).toBe(false);
  });
});
```

- [ ] **Step 6: Run to verify failure, then implement**

Run: `npm test -- src/lib/recipe-schema.test.ts` — expected FAIL (module not found).

Create `src/lib/recipe-schema.ts`:

```ts
import { z } from 'zod';

export const recipeIngredientSchema = z.object({
  name: z.string().trim().min(1, 'Ingredient name is required').max(100),
  quantity: z
    .number({ message: 'Enter a quantity' })
    .positive('Quantity must be greater than 0')
    .max(9_999_999.99),
  unit: z.string().trim().max(20).optional(),
});

export const recipeSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  yieldPerBatch: z
    .number({ message: 'Enter the pieces per batch' })
    .int('Whole pieces only')
    .min(1, 'At least 1 piece per batch')
    .max(10_000),
  notes: z.string().max(8000).optional(),
  productId: z.number().int().optional(),
  ingredients: z.array(recipeIngredientSchema).min(1, 'Add at least one ingredient'),
});

export type RecipeSchema = z.infer<typeof recipeSchema>;
```

- [ ] **Step 7: Run to verify schema tests pass, commit**

Run: `npm test -- src/lib/recipe-schema.test.ts` — expected 6 PASS.

```bash
git add src/lib/batch-calculator.ts src/lib/batch-calculator.test.ts src/lib/recipe-schema.ts src/lib/recipe-schema.test.ts
git commit -m "feat(admin): batch calculator math and recipe zod schema"
```

---

### Task 3: RecipeFormModal component

**Files:**
- Create: `src/components/recipe-form-modal/recipe-form-modal.tsx`
- Create: `src/components/recipe-form-modal/recipe-form-modal.test.tsx`
- Create: `src/components/recipe-form-modal/recipe-form-modal.stories.tsx`

**Interfaces:**
- Consumes: `recipeSchema` (Task 2), `SaveRecipeRequest` (Task 1), `Button`, `ApiError`, `ERROR_CLASS`/`FIELD_CLASS`/`LABEL_CLASS` from `src/lib/form-classes.ts`.
- Produces:

```ts
export interface RecipeFormInitialValues extends SaveRecipeRequest {
  id: number;
}

export interface RecipeProductOption {
  id: number;
  name: string;
}

export interface RecipeFormModalProps {
  productOptions: RecipeProductOption[];
  onSave: (values: SaveRecipeRequest) => Promise<void>;
  onClose: () => void;
  initialValues?: RecipeFormInitialValues; // present = edit mode
  onDelete?: (id: number) => Promise<void>;
}
```

- [ ] **Step 1: Write the failing component tests**

Create `src/components/recipe-form-modal/recipe-form-modal.test.tsx`:

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RecipeFormModal } from './recipe-form-modal';

const PRODUCTS = [
  { id: 3, name: 'Choc Chip Cookies' },
  { id: 4, name: 'Banana Bread' },
];

const EDIT_VALUES = {
  id: 7,
  name: 'Chocolate Chip',
  yieldPerBatch: 8,
  notes: '## Steps',
  productId: 3,
  ingredients: [
    { name: 'Flour', quantity: 250, unit: 'g' },
    { name: 'Eggs', quantity: 1 },
  ],
};

describe('RecipeFormModal', () => {
  it('renders add mode with one empty ingredient row', () => {
    render(<RecipeFormModal productOptions={PRODUCTS} onSave={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Add recipe' })).toBeInTheDocument();
    expect(screen.getAllByLabelText(/ingredient name/i)).toHaveLength(1);
  });

  it('submits the typed recipe with ingredient order preserved', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<RecipeFormModal productOptions={PRODUCTS} onSave={onSave} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Name'), 'Chocolate Chip');
    await user.type(screen.getByLabelText('Pieces per batch'), '8');
    await user.type(screen.getAllByLabelText(/ingredient name/i)[0], 'Flour');
    await user.type(screen.getAllByLabelText(/quantity/i)[0], '250');
    await user.type(screen.getAllByLabelText(/unit/i)[0], 'g');
    await user.click(screen.getByRole('button', { name: 'Add ingredient' }));
    await user.type(screen.getAllByLabelText(/ingredient name/i)[1], 'Eggs');
    await user.type(screen.getAllByLabelText(/quantity/i)[1], '1');
    await user.click(screen.getByRole('button', { name: 'Add recipe' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave).toHaveBeenCalledWith({
      name: 'Chocolate Chip',
      yieldPerBatch: 8,
      notes: undefined,
      productId: undefined,
      ingredients: [
        { name: 'Flour', quantity: 250, unit: 'g' },
        { name: 'Eggs', quantity: 1, unit: undefined },
      ],
    });
  });

  it('sends the selected product id', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<RecipeFormModal productOptions={PRODUCTS} onSave={onSave} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Name'), 'Chocolate Chip');
    await user.type(screen.getByLabelText('Pieces per batch'), '8');
    await user.selectOptions(screen.getByLabelText('Linked product'), '3');
    await user.type(screen.getAllByLabelText(/ingredient name/i)[0], 'Flour');
    await user.type(screen.getAllByLabelText(/quantity/i)[0], '250');
    await user.click(screen.getByRole('button', { name: 'Add recipe' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][0].productId).toBe(3);
  });

  it('prefills edit mode and removes an ingredient row', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <RecipeFormModal
        productOptions={PRODUCTS}
        initialValues={EDIT_VALUES}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Edit recipe' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Chocolate Chip');
    expect(screen.getAllByLabelText(/ingredient name/i)).toHaveLength(2);

    await user.click(screen.getAllByRole('button', { name: /remove ingredient/i })[1]);
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][0].ingredients).toEqual([
      { name: 'Flour', quantity: 250, unit: 'g' },
    ]);
  });

  it('shows a validation error instead of submitting when no ingredient is filled in', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<RecipeFormModal productOptions={PRODUCTS} onSave={onSave} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Name'), 'Chocolate Chip');
    await user.type(screen.getByLabelText('Pieces per batch'), '8');
    await user.click(screen.getByRole('button', { name: 'Add recipe' }));

    expect(await screen.findAllByRole('alert')).not.toHaveLength(0);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('deletes after confirmation in edit mode', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(
      <RecipeFormModal
        productOptions={PRODUCTS}
        initialValues={EDIT_VALUES}
        onSave={vi.fn()}
        onDelete={onDelete}
        onClose={onClose}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Delete recipe' }));
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }));

    await waitFor(() => expect(onDelete).toHaveBeenCalledWith(7));
    expect(onClose).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test -- src/components/recipe-form-modal`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement the modal**

Create `src/components/recipe-form-modal/recipe-form-modal.tsx`. Follow `product-form-modal.tsx` for the dialog shell (overlay div + `role="dialog"` + focused heading + Escape handling + `ApiError` mapping in `onSubmit`); the form internals differ as follows:

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactElement } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import type { SaveRecipeRequest } from '../../api/admin-types';
import { ApiError } from '../../api/client';
import { ERROR_CLASS, FIELD_CLASS, LABEL_CLASS } from '../../lib/form-classes';
import { recipeSchema, type RecipeSchema } from '../../lib/recipe-schema';
import { Button } from '../button/button';

export interface RecipeFormInitialValues extends SaveRecipeRequest {
  id: number;
}

export interface RecipeProductOption {
  id: number;
  name: string;
}

export interface RecipeFormModalProps {
  productOptions: RecipeProductOption[];
  onSave: (values: SaveRecipeRequest) => Promise<void>;
  onClose: () => void;
  initialValues?: RecipeFormInitialValues;
  onDelete?: (id: number) => Promise<void>;
}

const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const NO_PRODUCT_VALUE = '';

function toFormValues(initialValues?: RecipeFormInitialValues): RecipeSchema {
  if (!initialValues) {
    return {
      name: '',
      yieldPerBatch: 1,
      notes: '',
      productId: undefined,
      ingredients: [{ name: '', quantity: Number.NaN, unit: '' }],
    };
  }
  return {
    name: initialValues.name,
    yieldPerBatch: initialValues.yieldPerBatch,
    notes: initialValues.notes ?? '',
    productId: initialValues.productId,
    ingredients: initialValues.ingredients.map((ingredient) => ({
      name: ingredient.name,
      quantity: ingredient.quantity,
      unit: ingredient.unit ?? '',
    })),
  };
}

export function RecipeFormModal({
  productOptions,
  onSave,
  onClose,
  initialValues,
  onDelete,
}: RecipeFormModalProps): ReactElement {
  const isEditMode = !!initialValues;
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [submitError, setSubmitError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RecipeSchema>({
    resolver: zodResolver(recipeSchema),
    defaultValues: toFormValues(initialValues),
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'ingredients' });

  async function onSubmit(values: RecipeSchema): Promise<void> {
    setSubmitError(undefined);
    setIsSubmitting(true);
    const payload: SaveRecipeRequest = {
      name: values.name.trim(),
      yieldPerBatch: values.yieldPerBatch,
      notes: values.notes?.trim() ? values.notes.trim() : undefined,
      productId: values.productId,
      ingredients: values.ingredients.map((ingredient) => ({
        name: ingredient.name.trim(),
        quantity: ingredient.quantity,
        unit: ingredient.unit?.trim() ? ingredient.unit.trim() : undefined,
      })),
    };

    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof ApiError ? (err.detail ?? err.title) : GENERIC_ERROR_MESSAGE);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!initialValues || !onDelete) {
      return;
    }
    setSubmitError(undefined);
    setIsDeleting(true);
    try {
      await onDelete(initialValues.id);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof ApiError ? (err.detail ?? err.title) : GENERIC_ERROR_MESSAGE);
      setIsDeleting(false);
    }
  }

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isSubmitting]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[90vh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-2xl bg-cream p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className="font-display text-2xl text-ink outline-none">
          {isEditMode ? 'Edit recipe' : 'Add recipe'}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          {submitError ? (
            <p role="alert" className={ERROR_CLASS}>
              {submitError}
            </p>
          ) : null}

          <div className="flex flex-col gap-1">
            <label htmlFor="recipe-name" className={LABEL_CLASS}>
              Name
            </label>
            <input
              id="recipe-name"
              className={FIELD_CLASS}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'recipe-name-error' : undefined}
              {...register('name')}
            />
            {errors.name ? (
              <p id="recipe-name-error" role="alert" className={ERROR_CLASS}>
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="recipe-yield" className={LABEL_CLASS}>
              Pieces per batch
            </label>
            <input
              id="recipe-yield"
              type="number"
              className={FIELD_CLASS}
              aria-invalid={errors.yieldPerBatch ? true : undefined}
              aria-describedby={errors.yieldPerBatch ? 'recipe-yield-error' : undefined}
              {...register('yieldPerBatch', { valueAsNumber: true })}
            />
            {errors.yieldPerBatch ? (
              <p id="recipe-yield-error" role="alert" className={ERROR_CLASS}>
                {errors.yieldPerBatch.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="recipe-product" className={LABEL_CLASS}>
              Linked product
            </label>
            <select
              id="recipe-product"
              className={FIELD_CLASS}
              {...register('productId', {
                setValueAs: (value: string) =>
                  value === NO_PRODUCT_VALUE ? undefined : Number(value),
              })}
            >
              <option value={NO_PRODUCT_VALUE}>None</option>
              {productOptions.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className={LABEL_CLASS}>Ingredients (per batch)</legend>
            {errors.ingredients?.root || errors.ingredients?.message ? (
              <p role="alert" className={ERROR_CLASS}>
                {errors.ingredients.root?.message ?? errors.ingredients.message}
              </p>
            ) : null}
            {fields.map((field, index) => (
              <div key={field.id} className="flex items-start gap-2">
                <div className="flex flex-1 flex-col gap-1">
                  <label htmlFor={`ingredient-name-${index}`} className="sr-only">
                    Ingredient name {index + 1}
                  </label>
                  <input
                    id={`ingredient-name-${index}`}
                    placeholder="Ingredient"
                    className={FIELD_CLASS}
                    aria-invalid={errors.ingredients?.[index]?.name ? true : undefined}
                    {...register(`ingredients.${index}.name`)}
                  />
                  {errors.ingredients?.[index]?.name ? (
                    <p role="alert" className={ERROR_CLASS}>
                      {errors.ingredients[index]?.name?.message}
                    </p>
                  ) : null}
                </div>
                <div className="flex w-20 flex-col gap-1">
                  <label htmlFor={`ingredient-quantity-${index}`} className="sr-only">
                    Quantity {index + 1}
                  </label>
                  <input
                    id={`ingredient-quantity-${index}`}
                    type="number"
                    step="0.01"
                    placeholder="Qty"
                    className={FIELD_CLASS}
                    aria-invalid={errors.ingredients?.[index]?.quantity ? true : undefined}
                    {...register(`ingredients.${index}.quantity`, { valueAsNumber: true })}
                  />
                  {errors.ingredients?.[index]?.quantity ? (
                    <p role="alert" className={ERROR_CLASS}>
                      {errors.ingredients[index]?.quantity?.message}
                    </p>
                  ) : null}
                </div>
                <div className="flex w-16 flex-col gap-1">
                  <label htmlFor={`ingredient-unit-${index}`} className="sr-only">
                    Unit {index + 1}
                  </label>
                  <input
                    id={`ingredient-unit-${index}`}
                    placeholder="Unit"
                    className={FIELD_CLASS}
                    {...register(`ingredients.${index}.unit`)}
                  />
                </div>
                <button
                  type="button"
                  aria-label={`Remove ingredient ${index + 1}`}
                  disabled={fields.length === 1}
                  onClick={() => remove(index)}
                  className="min-h-11 px-2 text-taupe disabled:opacity-40"
                >
                  ✕
                </button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() => append({ name: '', quantity: Number.NaN, unit: '' })}
            >
              Add ingredient
            </Button>
          </fieldset>

          <div className="flex flex-col gap-1">
            <label htmlFor="recipe-notes" className={LABEL_CLASS}>
              Method / notes (markdown)
            </label>
            <textarea
              id="recipe-notes"
              rows={8}
              className={FIELD_CLASS}
              aria-invalid={errors.notes ? true : undefined}
              aria-describedby={errors.notes ? 'recipe-notes-error' : undefined}
              {...register('notes')}
            />
            {errors.notes ? (
              <p id="recipe-notes-error" role="alert" className={ERROR_CLASS}>
                {errors.notes.message}
              </p>
            ) : null}
          </div>

          <div className="mt-2 flex items-center justify-between gap-3">
            {isEditMode && onDelete ? (
              isConfirmingDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-ink">Delete this recipe?</span>
                  <Button
                    type="button"
                    variant="outline"
                    isDisabled={isDeleting}
                    onClick={() => setIsConfirmingDelete(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    isDisabled={isDeleting}
                    isLoading={isDeleting}
                    onClick={handleConfirmDelete}
                  >
                    Yes, delete
                  </Button>
                </div>
              ) : (
                <Button type="button" variant="outline" onClick={() => setIsConfirmingDelete(true)}>
                  Delete recipe
                </Button>
              )
            ) : (
              <span />
            )}

            <Button type="submit" isDisabled={isSubmitting} isLoading={isSubmitting}>
              {isEditMode ? 'Save changes' : 'Add recipe'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run the component tests to verify they pass**

Run: `npm test -- src/components/recipe-form-modal`
Expected: 6 PASS. If the `productId` select needs `valueAsNumber` handling adjusted (RHF `setValueAs` on selects), fix in the component — the contract is: unselected → `productId: undefined`, selected → the numeric id.

- [ ] **Step 5: Add the Storybook stories**

Create `src/components/recipe-form-modal/recipe-form-modal.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import { RecipeFormModal } from './recipe-form-modal';

const meta = {
  title: 'Admin/RecipeFormModal',
  component: RecipeFormModal,
  args: {
    productOptions: [
      { id: 3, name: 'Choc Chip Cookies' },
      { id: 4, name: 'Banana Bread' },
    ],
    onSave: async () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof RecipeFormModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AddMode: Story = {};

export const EditMode: Story = {
  args: {
    initialValues: {
      id: 7,
      name: 'Chocolate Chip',
      yieldPerBatch: 8,
      notes: '## Steps\n1. Cream **butter** and sugar\n2. Chill 30 mins',
      productId: 3,
      ingredients: [
        { name: 'Flour', quantity: 250, unit: 'g' },
        { name: 'Butter', quantity: 115, unit: 'g' },
        { name: 'Eggs', quantity: 1 },
      ],
    },
    onDelete: async () => {},
  },
};
```

Check the title convention against an existing story (e.g. `product-form-modal.stories.tsx`) and match it exactly.

- [ ] **Step 6: Verify Storybook builds, commit**

Run: `npm run build-storybook` (check `package.json` scripts for the exact name; skip if CI doesn't build Storybook and just run `npm test`).

```bash
git add src/components/recipe-form-modal
git commit -m "feat(admin): recipe form modal with dynamic ingredient rows"
```

---

### Task 4: Recipes list page, routes, nav

**Files:**
- Create: `src/pages/admin/admin-recipes-page.tsx`
- Create: `src/pages/admin/admin-recipes-page.test.tsx`
- Modify: `src/router.tsx` (two new lazy routes)
- Modify: `src/pages/admin/admin-layout.tsx` (nav link)
- Modify: `src/pages/admin/admin-layout.test.tsx` (nav assertion — read the file first and extend its existing pattern)

**Interfaces:**
- Consumes: `getAdminRecipes`, `getAdminProducts`, `createRecipe`, `deleteRecipe` (Task 1), `RecipeFormModal` (Task 3), `PageState`, `Button`.
- Produces: route `/admin/recipes` (list) plus the Recipes nav link. The `/admin/recipes/:id` route is registered in Task 5, together with the page it points at — register only `/admin/recipes` in this task so the build never references a missing file.
- Query keys: `['admin', 'recipes']` for the list, `['admin', 'recipes', id]` for details (Task 5).

- [ ] **Step 1: Write the failing page tests**

Create `src/pages/admin/admin-recipes-page.test.tsx`. Read `admin-products-page.test.tsx` first and mirror its setup (QueryClientProvider wrapper, router wrapper, api mocks via `vi.mock`). The tests to include:

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminRecipeListItem } from '../../api/admin-types';
import { AdminRecipesPage } from './admin-recipes-page';

vi.mock('../../api/admin', () => ({
  getAdminRecipes: vi.fn(),
  getAdminProducts: vi.fn(),
  createRecipe: vi.fn(),
}));

import { getAdminProducts, getAdminRecipes } from '../../api/admin';

const RECIPES: AdminRecipeListItem[] = [
  { id: 7, name: 'Chocolate Chip', yieldPerBatch: 8, ingredientCount: 5, productId: 3, productName: 'Choc Chip Cookies' },
  { id: 8, name: 'Banana Bread', yieldPerBatch: 2, ingredientCount: 7 },
];

function renderPage() {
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
  vi.mocked(getAdminProducts).mockResolvedValue([]);
});

describe('AdminRecipesPage', () => {
  it('lists recipes with yield per batch', async () => {
    vi.mocked(getAdminRecipes).mockResolvedValue(RECIPES);
    renderPage();

    expect(await screen.findByText('Chocolate Chip')).toBeInTheDocument();
    expect(screen.getByText(/8 per batch/i)).toBeInTheDocument();
    expect(screen.getByText('Banana Bread')).toBeInTheDocument();
  });

  it('links each recipe to its detail page', async () => {
    vi.mocked(getAdminRecipes).mockResolvedValue(RECIPES);
    renderPage();

    const link = await screen.findByRole('link', { name: /chocolate chip/i });
    expect(link).toHaveAttribute('href', '/admin/recipes/7');
  });

  it('shows the empty state when there are no recipes', async () => {
    vi.mocked(getAdminRecipes).mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText(/no recipes yet/i)).toBeInTheDocument();
  });

  it('opens the add modal', async () => {
    vi.mocked(getAdminRecipes).mockResolvedValue([]);
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Add recipe' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
```

Adjust the mock/wrapper details to match what `admin-products-page.test.tsx` actually does (e.g. if it stubs `fetch` instead of `vi.mock`) — the behavioral assertions above are the contract.

- [ ] **Step 2: Run to verify failure**

Run: `npm test -- src/pages/admin/admin-recipes-page`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement the list page**

Create `src/pages/admin/admin-recipes-page.tsx`:

```tsx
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
    queryKey: ['admin', 'products'],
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
```

- [ ] **Step 4: Register the route and nav link**

In `src/router.tsx`, add with the other admin lazy imports:

```tsx
const AdminRecipesPage = lazy(() =>
  import('./pages/admin/admin-recipes-page').then((m) => ({ default: m.AdminRecipesPage })),
);
```

and in the `/admin` children, after the `products` route:

```tsx
{ path: 'recipes', element: withSuspense(<AdminRecipesPage />) },
```

In `src/pages/admin/admin-layout.tsx`, after the Products `NavLink`:

```tsx
<NavLink to="/admin/recipes" className={navLinkClassName}>
  Recipes
</NavLink>
```

Extend `admin-layout.test.tsx` the same way its Products nav assertion works (read it first; add the equivalent assertion for a "Recipes" link).

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npm test -- src/pages/admin`
Expected: all PASS including the new page tests and the extended layout test.

- [ ] **Step 6: Commit**

```bash
git add src/pages/admin/admin-recipes-page.tsx src/pages/admin/admin-recipes-page.test.tsx src/router.tsx src/pages/admin/admin-layout.tsx src/pages/admin/admin-layout.test.tsx
git commit -m "feat(admin): recipes list page with add modal and nav"
```

---

### Task 5: Recipe detail page with batch calculator

**Files:**
- Run: `npm install react-markdown`
- Create: `src/pages/admin/admin-recipe-detail-page.tsx`
- Create: `src/pages/admin/admin-recipe-detail-page.test.tsx`
- Modify: `src/router.tsx` (detail route)

**Interfaces:**
- Consumes: `getAdminRecipe`, `updateRecipe`, `deleteRecipe`, `getAdminProducts` (Task 1), `batchesNeeded`/`formatQuantity` (Task 2), `RecipeFormModal` (Task 3), `RECIPES_QUERY_KEY` (Task 4).
- Produces: route `/admin/recipes/:id`.

- [ ] **Step 1: Install react-markdown**

Run: `npm install react-markdown`
Expected: added to `dependencies` in `package.json`, lockfile updated, `npm run build` still green.

- [ ] **Step 2: Write the failing page tests**

Create `src/pages/admin/admin-recipe-detail-page.test.tsx` (same wrapper approach as Task 4, plus a route param — render inside `<MemoryRouter initialEntries={['/admin/recipes/7']}><Routes><Route path="/admin/recipes/:id" element={<AdminRecipeDetailPage />} /></Routes></MemoryRouter>`):

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminRecipeDto } from '../../api/admin-types';
import { AdminRecipeDetailPage } from './admin-recipe-detail-page';

vi.mock('../../api/admin', () => ({
  getAdminRecipe: vi.fn(),
  getAdminProducts: vi.fn(),
  updateRecipe: vi.fn(),
  deleteRecipe: vi.fn(),
}));

import { getAdminProducts, getAdminRecipe } from '../../api/admin';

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
  vi.mocked(getAdminRecipe).mockResolvedValue(RECIPE);
  vi.mocked(getAdminProducts).mockResolvedValue([]);
});

describe('AdminRecipeDetailPage', () => {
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
});
```

- [ ] **Step 3: Run to verify failure**

Run: `npm test -- src/pages/admin/admin-recipe-detail-page`
Expected: FAIL — module not found.

- [ ] **Step 4: Implement the detail page**

Create `src/pages/admin/admin-recipe-detail-page.tsx`:

```tsx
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
    queryKey: ['admin', 'products'],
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
        <section aria-label="Method" className="prose prose-sm mt-6 max-w-none text-ink">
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
```

Styling note: if the Tailwind `prose` classes don't exist (no typography plugin), style the markdown block with plain utilities instead — e.g. wrap in `[&_h2]:font-display [&_h2]:text-xl [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_p]:mt-2` — do NOT add the typography plugin as a new dependency.

- [ ] **Step 5: Register the detail route**

In `src/router.tsx`, add the lazy import:

```tsx
const AdminRecipeDetailPage = lazy(() =>
  import('./pages/admin/admin-recipe-detail-page').then((m) => ({
    default: m.AdminRecipeDetailPage,
  })),
);
```

and after the `recipes` route:

```tsx
{ path: 'recipes/:id', element: withSuspense(<AdminRecipeDetailPage />) },
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npm test -- src/pages/admin/admin-recipe-detail-page`
Expected: 6 PASS.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json src/pages/admin/admin-recipe-detail-page.tsx src/pages/admin/admin-recipe-detail-page.test.tsx src/router.tsx
git commit -m "feat(admin): recipe detail page with batch calculator and markdown method"
```

---

### Task 6: PWA precache check, full verification, PR

**Files:**
- Possibly modify: `vite.config.ts` (only if admin chunks are excluded from precache by name patterns that miss the new pages)

**Interfaces:**
- Consumes: everything above.
- Produces: an open PR `feat/admin-recipes → main` on `paurodriguez0220/bakedmanila-web`.

- [ ] **Step 1: Check the PWA precache exclusion**

The repo deliberately excludes admin chunks from the PWA precache (commit `6113c87`). Open `vite.config.ts`, find that exclusion, and verify it also covers the two new lazy admin chunks (it likely matches by chunk name pattern — if it lists chunks explicitly, add the new ones the same way).

- [ ] **Step 2: Full suite + build**

```bash
npm test
npm run build
```
Expected: all tests green (169 before + ~27 new), production build clean.

- [ ] **Step 3: Verify remote and account per push policy**

```bash
git remote get-url origin
gh auth status
```
Expected: origin is `paurodriguez0220/bakedmanila-web`; active gh account is **paurodriguez0220** (switch with `gh auth switch --user paurodriguez0220` if not). NEVER push with the work account.

- [ ] **Step 4: Push and open the PR**

```bash
git push -u origin feat/admin-recipes
gh pr create --title "feat: admin recipes tab with batch calculator" --body "## Summary
- New admin Recipes tab: list page, create/edit modal (dynamic ingredient rows, optional product link), detail page
- Batch calculator: pieces or batches input, rounds up to whole batches, scales ingredient quantities
- Markdown method/notes rendered with react-markdown (new dependency)
- Spec: bakedmanila-api/docs/superpowers/specs/2026-07-06-admin-recipes-design.md

## Depends on
- paurodriguez0220/bakedmanila-api feat/admin-recipes (API endpoints) — merge that first

## Test plan
- [x] Wire-contract tests for all five recipe API calls
- [x] Calculator + schema unit tests (round-up edge cases)
- [x] Component tests: modal, list page, detail page
- [x] Storybook stories for RecipeFormModal
- [x] Full suite + production build green

🤖 Generated with [Claude Code](https://claude.com/claude-code)"
```
Expected: PR URL printed; `cicd-web` CI green.
