import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useState } from 'react';
import {
  createProduct,
  deleteProduct,
  deleteProductImage,
  getAdminProducts,
  updateProduct,
  uploadProductImage,
} from '../../api/admin';
import type { AdminProductDto, SaveProductRequest } from '../../api/admin-types';
import { ApiError } from '../../api/client';
import { Button } from '../../components/button/button';
import { PageState } from '../../components/page-state/page-state';
import type { ProductFormInitialValues } from '../../components/product-form-modal/product-form-modal';
import { ProductFormModal } from '../../components/product-form-modal/product-form-modal';
import { formatPeso } from '../../lib/money';

const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const EMPTY_MESSAGE = 'No products yet — add your first one!';
const PRODUCTS_QUERY_KEY = ['admin', 'products'] as const;

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.detail ?? error.title;
  }
  return GENERIC_ERROR_MESSAGE;
}

function toInitialValues(product: AdminProductDto): ProductFormInitialValues {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    priceCentavos: product.priceCentavos,
    isAvailable: product.isAvailable,
    sortOrder: product.sortOrder,
  };
}

export function AdminProductsPage(): ReactElement {
  const [bannerError, setBannerError] = useState<string | undefined>();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProductDto | null>(null);
  const [togglingIds, setTogglingIds] = useState<ReadonlySet<number>>(new Set());
  const queryClient = useQueryClient();

  const {
    data: products,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: PRODUCTS_QUERY_KEY,
    queryFn: getAdminProducts,
  });

  function markToggling(id: number): void {
    setTogglingIds((previous) => new Set(previous).add(id));
  }

  function unmarkToggling(id: number): void {
    setTogglingIds((previous) => {
      const next = new Set(previous);
      next.delete(id);
      return next;
    });
  }

  const createMutation = useMutation({
    mutationFn: (request: SaveProductRequest) => createProduct(request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, request }: { id: number; request: SaveProductRequest }) =>
      updateProduct(id, request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteProduct(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY }),
  });

  const uploadImageMutation = useMutation({
    mutationFn: ({ id, file }: { id: number; file: File }) => uploadProductImage(id, file),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY }),
  });

  const deleteImageMutation = useMutation({
    mutationFn: ({ productId, imageId }: { productId: number; imageId: number }) =>
      deleteProductImage(productId, imageId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, request }: { id: number; request: SaveProductRequest }) =>
      updateProduct(id, request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY }),
    onError: (mutationError) => setBannerError(errorMessage(mutationError)),
    onSettled: (_data, _error, { id }) => unmarkToggling(id),
  });

  function handleToggleAvailability(product: AdminProductDto): void {
    setBannerError(undefined);
    markToggling(product.id);
    toggleMutation.mutate({
      id: product.id,
      request: {
        name: product.name,
        slug: product.slug,
        description: product.description,
        priceCentavos: product.priceCentavos,
        isAvailable: !product.isAvailable,
        sortOrder: product.sortOrder,
      },
    });
  }

  async function handleAddSave(values: SaveProductRequest): Promise<void> {
    await createMutation.mutateAsync(values);
  }

  async function handleEditSave(id: number, values: SaveProductRequest): Promise<void> {
    await updateMutation.mutateAsync({ id, request: values });
  }

  async function handleDelete(id: number): Promise<void> {
    await deleteMutation.mutateAsync(id);
  }

  async function handleUploadImage(productId: number, file: File): Promise<void> {
    await uploadImageMutation.mutateAsync({ id: productId, file });
  }

  async function handleDeleteImage(productId: number, imageId: number): Promise<void> {
    await deleteImageMutation.mutateAsync({ productId, imageId });
  }

  // The modal keeps the product snapshot captured when "Edit" was clicked, but the
  // image list must reflect the latest fetched data so uploads/deletes show up live
  // without closing and reopening the modal.
  const editingProductImages = editingProduct
    ? (products?.find((product) => product.id === editingProduct.id)?.images ??
      editingProduct.images)
    : [];

  return (
    <main className="px-6 py-12">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl text-ink">Products</h1>
        <Button onClick={() => setIsAddModalOpen(true)}>Add product</Button>
      </div>

      {bannerError ? (
        <p role="alert" className="mt-4 rounded-2xl bg-surface p-4 text-sm text-red-700">
          {bannerError}
        </p>
      ) : null}

      <div className="mt-6">
        {isPending ? <PageState variant="loading" /> : null}
        {isError ? (
          <PageState variant="error" message={errorMessage(error)} onRetry={() => refetch()} />
        ) : null}
        {!isPending && !isError && products.length === 0 ? (
          <PageState variant="empty" message={EMPTY_MESSAGE} />
        ) : null}
        {!isPending && !isError && products.length > 0 ? (
          <div className="flex flex-col gap-3">
            {products.map((product) => (
              <article
                key={product.id}
                className="flex items-center gap-4 rounded-2xl bg-surface p-4 shadow-[0_2px_10px_rgba(20,18,16,0.07)]"
              >
                {product.images[0] ? (
                  <img
                    src={product.images[0].url}
                    alt={product.name}
                    className="h-16 w-16 rounded-xl object-cover"
                  />
                ) : (
                  <div
                    role="img"
                    aria-label={product.name}
                    className="flex h-16 w-16 items-center justify-center rounded-xl bg-taupe/20 text-xs text-taupe"
                  >
                    No image
                  </div>
                )}

                <div className="flex flex-1 flex-col">
                  <span className="font-medium text-ink">{product.name}</span>
                  <span className="text-sm text-taupe">{formatPeso(product.priceCentavos)}</span>
                  <span className="text-xs text-taupe">Sort order: {product.sortOrder}</span>
                </div>

                <Button
                  variant="outline"
                  isDisabled={togglingIds.has(product.id)}
                  onClick={() => handleToggleAvailability(product)}
                >
                  {product.isAvailable ? 'Mark unavailable' : 'Mark available'}
                </Button>

                <Button variant="outline" onClick={() => setEditingProduct(product)}>
                  Edit {product.name}
                </Button>
              </article>
            ))}
          </div>
        ) : null}
      </div>

      {isAddModalOpen ? (
        <ProductFormModal onSave={handleAddSave} onClose={() => setIsAddModalOpen(false)} />
      ) : null}

      {editingProduct ? (
        <ProductFormModal
          initialValues={toInitialValues(editingProduct)}
          images={editingProductImages}
          onUploadImage={(file) => handleUploadImage(editingProduct.id, file)}
          onDeleteImage={(imageId) => handleDeleteImage(editingProduct.id, imageId)}
          onSave={(values) => handleEditSave(editingProduct.id, values)}
          onDelete={handleDelete}
          onClose={() => setEditingProduct(null)}
        />
      ) : null}
    </main>
  );
}
