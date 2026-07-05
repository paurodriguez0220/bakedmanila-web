import { apiFetch } from './client';
import type { ProductDto } from './types';

export function getProducts(): Promise<ProductDto[]> {
  return apiFetch<ProductDto[]>('/api/products');
}

export function getProduct(slug: string): Promise<ProductDto> {
  return apiFetch<ProductDto>(`/api/products/${encodeURIComponent(slug)}`);
}
