import { apiFetch } from './client';

export function login(
  email: string,
  password: string,
): Promise<{ token: string; expiresAtUtc: string }> {
  return apiFetch<{ token: string; expiresAtUtc: string }>('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}
