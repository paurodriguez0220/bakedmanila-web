import { act } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApiError } from './client';
import {
  createProduct,
  deleteProduct,
  getAdminOrders,
  updateOrderPayment,
  updateOrderStatus,
  updateProduct,
  uploadProductImage,
} from './admin';
import { useAdminAuthStore } from '../stores/admin-auth';

function mockFetchOnce(status: number, body: unknown, contentType = 'application/json') {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: body === undefined ? {} : { 'Content-Type': contentType },
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => {
  act(() =>
    useAdminAuthStore
      .getState()
      .setSession('tok-abc', new Date(Date.now() + 60_000).toISOString(), 'admin@bakedmanila.ph'),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  act(() => useAdminAuthStore.getState().logout());
});

it('injects the Authorization header from the auth store', async () => {
  const fetchMock = mockFetchOnce(200, []);
  await getAdminOrders({});

  const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  const headers = init.headers as Record<string, string>;
  expect(headers.Authorization).toBe('Bearer tok-abc');
});

it('logs out and rethrows on a 401 response', async () => {
  mockFetchOnce(401, { title: 'Unauthorized' });

  await expect(getAdminOrders({})).rejects.toBeInstanceOf(ApiError);
  expect(useAdminAuthStore.getState().token).toBeUndefined();
});

it('does not log out on non-401 errors', async () => {
  mockFetchOnce(500, { title: 'Server Error' });

  await expect(updateOrderStatus(1, 'Confirmed')).rejects.toBeInstanceOf(ApiError);
  expect(useAdminAuthStore.getState().token).toBe('tok-abc');
});

it('builds the query string from provided filters and omits empty ones', async () => {
  const fetchMock = mockFetchOnce(200, []);
  await getAdminOrders({ status: 'Pending', from: undefined, to: '' });

  const [url] = fetchMock.mock.calls[0] as [string];
  expect(url).toContain('?status=Pending');
  expect(url).not.toContain('from=');
  expect(url).not.toContain('to=');
});

it('sends no query string when no filters are provided', async () => {
  const fetchMock = mockFetchOnce(200, []);
  await getAdminOrders({});

  const [url] = fetchMock.mock.calls[0] as [string];
  expect(url).not.toContain('?');
});

// Contract-pinning tests: these bugs shipped with a green suite because nothing
// asserted the exact URL and HTTP method each mutation sends. updateOrderStatus and
// updateOrderPayment originally sent PUT — the API's AdminOrdersController only
// accepts PATCH (405 otherwise). Pin every admin mutation's wire contract.

const ORDER_DTO = { id: 1, orderNumber: 'BM-2026-0001', status: 'Confirmed' };
const PRODUCT_DTO = { id: 1, slug: 'cookie', name: 'Cookie', images: [] };

it('sends PATCH to /api/admin/orders/{id}/status when advancing an order', async () => {
  const fetchMock = mockFetchOnce(200, ORDER_DTO);

  await updateOrderStatus(1, 'Confirmed');

  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url.endsWith('/api/admin/orders/1/status')).toBe(true);
  expect(init.method).toBe('PATCH');
});

it('sends PATCH to /api/admin/orders/{id}/payment when toggling payment', async () => {
  const fetchMock = mockFetchOnce(200, ORDER_DTO);

  await updateOrderPayment(1, 'Paid');

  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url.endsWith('/api/admin/orders/1/payment')).toBe(true);
  expect(init.method).toBe('PATCH');
});

it('sends POST to /api/admin/products when creating a product', async () => {
  const fetchMock = mockFetchOnce(201, PRODUCT_DTO);

  await createProduct({
    name: 'Cookie',
    slug: 'cookie',
    priceCentavos: 100,
    isAvailable: true,
    sortOrder: 0,
  });

  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url.endsWith('/api/admin/products')).toBe(true);
  expect(init.method).toBe('POST');
});

it('sends PUT to /api/admin/products/{id} when updating a product', async () => {
  const fetchMock = mockFetchOnce(200, PRODUCT_DTO);

  await updateProduct(1, {
    name: 'Cookie',
    slug: 'cookie',
    priceCentavos: 100,
    isAvailable: true,
    sortOrder: 0,
  });

  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url.endsWith('/api/admin/products/1')).toBe(true);
  expect(init.method).toBe('PUT');
});

it('sends DELETE to /api/admin/products/{id} when deleting a product', async () => {
  const fetchMock = mockFetchOnce(204, undefined);

  await deleteProduct(1);

  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url.endsWith('/api/admin/products/1')).toBe(true);
  expect(init.method).toBe('DELETE');
});

it('uploads product images as FormData without a manual Content-Type', async () => {
  const fetchMock = mockFetchOnce(200, { id: 1, url: '/img.jpg', sortOrder: 0 });
  const file = new File(['data'], 'photo.png', { type: 'image/png' });

  await uploadProductImage(1, file);

  const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(init.body).toBeInstanceOf(FormData);
  const headers = (init.headers ?? {}) as Record<string, string>;
  expect(headers['Content-Type']).toBeUndefined();
});
