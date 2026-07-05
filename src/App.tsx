import type { ReactElement } from 'react';

export function App(): ReactElement {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="font-sans text-xs font-semibold uppercase tracking-widest text-gold">
        Cookies &amp; banana bread, made to order
      </p>
      <h1 className="font-display text-4xl text-ink sm:text-5xl">BakedManila</h1>
    </main>
  );
}
