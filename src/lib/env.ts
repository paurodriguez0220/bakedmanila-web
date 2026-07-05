const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
if (apiBaseUrl === undefined) {
  throw new Error('Missing VITE_API_BASE_URL — copy .env.example to .env.local');
}

export const env = { apiBaseUrl } as const;
