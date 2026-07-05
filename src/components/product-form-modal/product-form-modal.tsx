import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactElement } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { AdminProductImage, SaveProductRequest } from '../../api/admin-types';
import { ApiError } from '../../api/client';
import { ERROR_CLASS, FIELD_CLASS, LABEL_CLASS } from '../../lib/form-classes';
import { productSchema, slugify } from '../../lib/product-schema';
import { Button } from '../button/button';
import { ProductImageManager } from '../product-image-manager/product-image-manager';

export interface ProductFormInitialValues extends SaveProductRequest {
  id: number;
}

export interface ProductFormModalProps {
  onSave: (values: SaveProductRequest) => Promise<void>;
  onClose: () => void;
  initialValues?: ProductFormInitialValues;
  onDelete?: (id: number) => Promise<void>;
  images?: AdminProductImage[];
  onUploadImage?: (file: File) => Promise<void>;
  onDeleteImage?: (imageId: number) => Promise<void>;
}

const ADD_MODE_PHOTOS_MESSAGE = 'Save the product first to add photos.';
const PHOTOS_UNAVAILABLE_MESSAGE = "Photo management isn't available here.";

const productFormSchema = productSchema.omit({ priceCentavos: true }).extend({
  price: z.number().min(0.01, 'Enter a price greater than 0').max(1_000_000),
});

type ProductForm = z.infer<typeof productFormSchema>;

const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const DUPLICATE_SLUG_MESSAGE = 'This slug is already in use.';

function toFormValues(initialValues?: ProductFormInitialValues): ProductForm {
  if (!initialValues) {
    return {
      name: '',
      slug: '',
      description: '',
      price: 0,
      isAvailable: true,
      sortOrder: 0,
    };
  }
  return {
    name: initialValues.name,
    slug: initialValues.slug,
    description: initialValues.description ?? '',
    price: initialValues.priceCentavos / 100,
    isAvailable: initialValues.isAvailable,
    sortOrder: initialValues.sortOrder,
  };
}

export function ProductFormModal({
  onSave,
  onClose,
  initialValues,
  onDelete,
  images,
  onUploadImage,
  onDeleteImage,
}: ProductFormModalProps): ReactElement {
  const isEditMode = !!initialValues;
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const slugTouchedRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    setError,
    formState: { errors },
  } = useForm<ProductForm>({
    resolver: zodResolver(productFormSchema),
    defaultValues: toFormValues(initialValues),
  });

  function handleNameBlur(): void {
    if (isEditMode || slugTouchedRef.current) {
      return;
    }
    const name = getValues('name');
    setValue('slug', slugify(name), { shouldValidate: true });
  }

  async function onSubmit(values: ProductForm): Promise<void> {
    setSubmitError(undefined);
    setIsSubmitting(true);
    const payload: SaveProductRequest = {
      name: values.name.trim(),
      slug: values.slug,
      description: values.description ? values.description.trim() : undefined,
      priceCentavos: Math.round(values.price * 100),
      isAvailable: values.isAvailable,
      sortOrder: values.sortOrder,
    };

    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError('slug', { message: err.detail ?? DUPLICATE_SLUG_MESSAGE });
      } else if (err instanceof ApiError) {
        setSubmitError(err.detail ?? err.title);
      } else {
        setSubmitError(GENERIC_ERROR_MESSAGE);
      }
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
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl bg-cream p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className="font-display text-2xl text-ink outline-none">
          {isEditMode ? 'Edit product' : 'Add product'}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          {submitError ? (
            <p role="alert" className={ERROR_CLASS}>
              {submitError}
            </p>
          ) : null}

          <div className="flex flex-col gap-1">
            <label htmlFor="product-name" className={LABEL_CLASS}>
              Name
            </label>
            <input
              id="product-name"
              className={FIELD_CLASS}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'product-name-error' : undefined}
              {...register('name', { onBlur: handleNameBlur })}
            />
            {errors.name ? (
              <p id="product-name-error" className={ERROR_CLASS}>
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="product-slug" className={LABEL_CLASS}>
              Slug
            </label>
            <input
              id="product-slug"
              className={FIELD_CLASS}
              aria-invalid={errors.slug ? true : undefined}
              aria-describedby={errors.slug ? 'product-slug-error' : undefined}
              {...register('slug', {
                onChange: () => {
                  slugTouchedRef.current = true;
                },
              })}
            />
            {errors.slug ? (
              <p id="product-slug-error" className={ERROR_CLASS}>
                {errors.slug.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="product-description" className={LABEL_CLASS}>
              Description
            </label>
            <textarea
              id="product-description"
              className={FIELD_CLASS}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={errors.description ? 'product-description-error' : undefined}
              {...register('description')}
            />
            {errors.description ? (
              <p id="product-description-error" className={ERROR_CLASS}>
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="product-price" className={LABEL_CLASS}>
              Price (₱)
            </label>
            <input
              id="product-price"
              type="number"
              step="0.01"
              className={FIELD_CLASS}
              aria-invalid={errors.price ? true : undefined}
              aria-describedby={errors.price ? 'product-price-error' : undefined}
              {...register('price', { valueAsNumber: true })}
            />
            {errors.price ? (
              <p id="product-price-error" className={ERROR_CLASS}>
                {errors.price.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="product-sort-order" className={LABEL_CLASS}>
              Sort order
            </label>
            <input
              id="product-sort-order"
              type="number"
              className={FIELD_CLASS}
              aria-invalid={errors.sortOrder ? true : undefined}
              aria-describedby={errors.sortOrder ? 'product-sort-order-error' : undefined}
              {...register('sortOrder', { valueAsNumber: true })}
            />
            {errors.sortOrder ? (
              <p id="product-sort-order-error" className={ERROR_CLASS}>
                {errors.sortOrder.message}
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <input
              id="product-is-available"
              type="checkbox"
              className="h-5 w-5"
              {...register('isAvailable')}
            />
            <label htmlFor="product-is-available" className={LABEL_CLASS}>
              Available
            </label>
          </div>

          <div className="mt-2 flex items-center justify-between gap-3">
            {isEditMode && onDelete ? (
              isConfirmingDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-ink">Delete this product?</span>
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
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsConfirmingDelete(true)}
                >
                  Delete product
                </Button>
              )
            ) : (
              <span />
            )}

            <Button type="submit" isDisabled={isSubmitting} isLoading={isSubmitting}>
              {isEditMode ? 'Save changes' : 'Add product'}
            </Button>
          </div>
        </form>

        {initialValues ? (
          onUploadImage && onDeleteImage ? (
            <ProductImageManager
              productId={initialValues.id}
              images={images ?? []}
              onUpload={onUploadImage}
              onDelete={onDeleteImage}
            />
          ) : (
            <p className="text-sm text-taupe">{PHOTOS_UNAVAILABLE_MESSAGE}</p>
          )
        ) : (
          <p className="text-sm text-taupe">{ADD_MODE_PHOTOS_MESSAGE}</p>
        )}
      </div>
    </div>
  );
}
