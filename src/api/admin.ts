import { ApiError, apiFetch } from './client';
import { useAdminAuthStore } from '../stores/admin-auth';
import type {
  AdminOrderDto,
  AdminProductDto,
  AdminProductImage,
  AdminRecipeDto,
  AdminRecipeListItem,
  OrderStatus,
  PaymentStatus,
  SaveProductRequest,
  SaveRecipeRequest,
} from './admin-types';

async function authFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = useAdminAuthStore.getState().token;
  try {
    return await apiFetch<T>(path, {
      ...init,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      useAdminAuthStore.getState().logout();
    }
    throw error;
  }
}

function buildQueryString(filters: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      params.append(key, value);
    }
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function getAdminOrders(filters: {
  status?: OrderStatus;
  from?: string;
  to?: string;
}): Promise<AdminOrderDto[]> {
  const query = buildQueryString(filters);
  return authFetch<AdminOrderDto[]>(`/api/admin/orders${query}`);
}

export function updateOrderStatus(id: number, status: OrderStatus): Promise<AdminOrderDto> {
  return authFetch<AdminOrderDto>(`/api/admin/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function updateOrderPayment(
  id: number,
  paymentStatus: PaymentStatus,
): Promise<AdminOrderDto> {
  return authFetch<AdminOrderDto>(`/api/admin/orders/${id}/payment`, {
    method: 'PATCH',
    body: JSON.stringify({ paymentStatus }),
  });
}

export function getAdminProducts(): Promise<AdminProductDto[]> {
  return authFetch<AdminProductDto[]>('/api/admin/products');
}

export function createProduct(request: SaveProductRequest): Promise<AdminProductDto> {
  return authFetch<AdminProductDto>('/api/admin/products', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export function updateProduct(
  id: number,
  request: SaveProductRequest,
): Promise<AdminProductDto> {
  return authFetch<AdminProductDto>(`/api/admin/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(request),
  });
}

export function deleteProduct(id: number): Promise<void> {
  return authFetch<void>(`/api/admin/products/${id}`, { method: 'DELETE' });
}

export function uploadProductImage(id: number, file: File): Promise<AdminProductImage> {
  const formData = new FormData();
  formData.append('file', file);
  return authFetch<AdminProductImage>(`/api/admin/products/${id}/images`, {
    method: 'POST',
    body: formData,
  });
}

export function deleteProductImage(productId: number, imageId: number): Promise<void> {
  return authFetch<void>(`/api/admin/products/${productId}/images/${imageId}`, {
    method: 'DELETE',
  });
}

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
