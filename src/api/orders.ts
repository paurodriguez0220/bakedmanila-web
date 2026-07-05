import { apiFetch } from './client';
import type { OrderDto, PlaceOrderRequest } from './types';

export function placeOrder(request: PlaceOrderRequest): Promise<OrderDto> {
  return apiFetch<OrderDto>('/api/orders', { method: 'POST', body: JSON.stringify(request) });
}

export function lookupOrder(orderNumber: string, phone: string): Promise<OrderDto> {
  return apiFetch<OrderDto>(
    `/api/orders/${encodeURIComponent(orderNumber)}?phone=${encodeURIComponent(phone)}`,
  );
}
