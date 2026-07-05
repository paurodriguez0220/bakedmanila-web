import { afterEach, expect, it, vi } from 'vitest';
import { login } from './auth';

afterEach(() => vi.restoreAllMocks());

function mockFetchOnce(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

// Regression test: login originally called /api/admin/auth/login, which the API
// 404s — the controller route is api/auth. Pin the exact URL and method.
it('POSTs credentials to /api/auth/login', async () => {
  const fetchMock = mockFetchOnce(200, { token: 'tok', expiresAtUtc: '2026-01-01T00:00:00Z' });

  await login('a@b.c', 'pw');

  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url.endsWith('/api/auth/login')).toBe(true);
  expect(init.method).toBe('POST');
  expect(init.body).toBe(JSON.stringify({ email: 'a@b.c', password: 'pw' }));
});
