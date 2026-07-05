import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { selectCount, useCartStore } from '../../stores/cart';

export function SiteHeader(): ReactElement {
  const count = useCartStore(selectCount);

  return (
    <header className="sticky top-0 z-10 border-b border-ink/10 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-6 py-3">
        <Link to="/" className="font-display text-2xl text-ink">
          BakedManila
        </Link>
        <nav className="flex items-center gap-4">
          <Link to="/orders/lookup" className="text-sm font-medium text-ink">
            Find my order
          </Link>
          {count > 0 ? (
            <Link
              to="/cart"
              className="inline-flex min-h-11 items-center rounded-full bg-ink px-3 text-sm font-medium text-cream"
            >
              Cart ({count})
            </Link>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
