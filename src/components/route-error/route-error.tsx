import type { ReactElement } from 'react';
import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router';
import { Button } from '../button/button';

export function RouteError(): ReactElement {
  const error = useRouteError();
  const navigate = useNavigate();
  const message = isRouteErrorResponse(error) ? error.statusText : 'Something went wrong.';

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-3xl text-ink">Oops, that didn&apos;t work</h1>
      <p className="text-taupe">{message} Try again, or message us on Instagram if it keeps happening.</p>
      <a href="https://instagram.com/_baked.manila" target="_blank" rel="noreferrer" className="font-medium text-gold">
        Message us on Instagram
      </a>
      <Button onClick={() => navigate('/')}>Back to menu</Button>
    </main>
  );
}
