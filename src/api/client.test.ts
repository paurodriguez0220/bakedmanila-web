import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, apiFetch } from './client';

afterEach(() => vi.restoreAllMocks());

function mockFetchOnce(status: number, body: unknown, contentType = 'application/json') {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
    body === undefined ? null : JSON.stringify(body),
    { status, headers: body === undefined ? {} : { 'Content-Type': contentType } },
  )));
}

it('returns parsed JSON on success', async () => {
  mockFetchOnce(200, [{ slug: 'classic-chip' }]);
  const result = await apiFetch<{ slug: string }[]>('/api/products');
  expect(result[0].slug).toBe('classic-chip');
});

it('throws ApiError with field errors from problem+json', async () => {
  mockFetchOnce(400, {
    title: 'Validation Failed', status: 400,
    errors: { Phone: ['Phone must be a PH mobile number, e.g. 09171234567.'] },
  }, 'application/problem+json');

  const error = await apiFetch('/api/orders', { method: 'POST', body: JSON.stringify({}) })
    .catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ApiError);
  expect((error as ApiError).status).toBe(400);
  expect((error as ApiError).fieldErrors?.Phone[0]).toMatch(/PH mobile/);
});

it('throws ApiError with title for non-JSON failures', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('oops', { status: 500 })));
  const error = await apiFetch('/api/products').catch((e: unknown) => e);
  expect((error as ApiError).status).toBe(500);
});

it('does not set a JSON Content-Type when the body is FormData', async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetchMock);

  const formData = new FormData();
  formData.append('file', new File(['data'], 'photo.png', { type: 'image/png' }));
  await apiFetch('/api/admin/products/1/images', { method: 'POST', body: formData });

  const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  const headers = (init.headers ?? {}) as Record<string, string>;
  expect(headers['Content-Type']).toBeUndefined();
});
