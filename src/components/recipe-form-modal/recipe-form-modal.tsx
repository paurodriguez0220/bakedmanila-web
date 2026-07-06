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
      yieldPerBatch: Number.NaN,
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
              placeholder="e.g. 12"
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
                    aria-describedby={
                      errors.ingredients?.[index]?.name ? `ingredient-name-${index}-error` : undefined
                    }
                    {...register(`ingredients.${index}.name`)}
                  />
                  {errors.ingredients?.[index]?.name ? (
                    <p id={`ingredient-name-${index}-error`} role="alert" className={ERROR_CLASS}>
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
                    aria-describedby={
                      errors.ingredients?.[index]?.quantity
                        ? `ingredient-quantity-${index}-error`
                        : undefined
                    }
                    {...register(`ingredients.${index}.quantity`, { valueAsNumber: true })}
                  />
                  {errors.ingredients?.[index]?.quantity ? (
                    <p id={`ingredient-quantity-${index}-error`} role="alert" className={ERROR_CLASS}>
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
                    aria-invalid={errors.ingredients?.[index]?.unit ? true : undefined}
                    aria-describedby={
                      errors.ingredients?.[index]?.unit ? `ingredient-unit-${index}-error` : undefined
                    }
                    {...register(`ingredients.${index}.unit`)}
                  />
                  {errors.ingredients?.[index]?.unit ? (
                    <p id={`ingredient-unit-${index}-error`} role="alert" className={ERROR_CLASS}>
                      {errors.ingredients[index]?.unit?.message}
                    </p>
                  ) : null}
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
