import { useQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { getProducts } from '../../api/products';
import { PageState } from '../../components/page-state/page-state';
import { ProductCard } from '../../components/product-card/product-card';

const EMPTY_MESSAGE = 'Nothing in the oven right now — check back Monday!';

export function MenuPage(): ReactElement {
  const { data: products, isPending, isError, error, refetch } = useQuery({
    queryKey: ['products'],
    queryFn: getProducts,
  });

  return (
    <main className="px-6 py-12">
      <p className="text-xs font-semibold uppercase tracking-widest text-gold">THIS WEEK&apos;S MENU</p>
      <h1 className="font-display text-3xl text-ink">
        Baked in small batches, <span className="text-gold-bright italic">gone by Sunday</span>
      </h1>

      <div className="mt-8">
        {isPending ? <PageState variant="loading" /> : null}
        {isError ? (
          <PageState
            variant="error"
            message={error instanceof Error ? error.message : undefined}
            onRetry={() => refetch()}
          />
        ) : null}
        {!isPending && !isError && products.length === 0 ? (
          <PageState variant="empty" message={EMPTY_MESSAGE} />
        ) : null}
        {!isPending && !isError && products.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        ) : null}
      </div>
    </main>
  );
}
