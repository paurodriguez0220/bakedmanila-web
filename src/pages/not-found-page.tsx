import type { ReactElement } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/button/button';

export function NotFoundPage(): ReactElement {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-3xl text-ink">This page isn&apos;t on the menu</h1>
      <p className="text-taupe">We couldn&apos;t find what you were looking for. Let&apos;s get you back to something tasty.</p>
      <Button onClick={() => navigate('/')}>Back to menu</Button>
    </main>
  );
}
