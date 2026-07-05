import { useQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ApiError } from '../../api/client';
import { getProduct } from '../../api/products';
import { AvailabilityBadge } from '../../components/availability-badge/availability-badge';
import { Button } from '../../components/button/button';
import { PageState } from '../../components/page-state/page-state';
import { QuantityStepper } from '../../components/quantity-stepper/quantity-stepper';
import { formatPeso } from '../../lib/money';
import { useCartStore } from '../../stores/cart';

const NOT_FOUND_MESSAGE = "This bake isn't on the menu.";

export function ProductPage(): ReactElement {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const addItem = useCartStore((state) => state.addItem);
  const [quantity, setQuantity] = useState(1);

  const {
    data: product,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => getProduct(slug ?? ''),
  });

  function handleAddToCart(): void {
    if (!product) {
      return;
    }
    addItem({ slug: product.slug, name: product.name, priceCentavos: product.priceCentavos }, quantity);
    navigate('/cart');
  }

  if (isPending) {
    return (
      <main className="px-6 py-12">
        <PageState variant="loading" />
      </main>
    );
  }

  if (isError) {
    const isNotFound = error instanceof ApiError && error.status === 404;
    return (
      <main className="flex flex-col items-center gap-4 px-6 py-12 text-center">
        <PageState variant="error" message={isNotFound ? NOT_FOUND_MESSAGE : undefined} />
        <Button onClick={() => navigate('/')}>Back to menu</Button>
      </main>
    );
  }

  const [image] = product.images;
  const total = formatPeso(product.priceCentavos * quantity);

  return (
    <main className="px-6 py-12">
      {image ? (
        <img src={image.url} alt={product.name} className="w-full rounded-2xl object-cover" />
      ) : null}
      <h1 className="mt-6 font-display text-3xl text-ink">{product.name}</h1>
      <p className="mt-2 font-semibold text-gold">{formatPeso(product.priceCentavos)}</p>
      <p className="mt-4 text-taupe">{product.description}</p>

      <div className="mt-8 flex flex-col items-start gap-4">
        {product.isAvailable ? (
          <>
            <QuantityStepper value={quantity} onChange={setQuantity} />
            <Button onClick={handleAddToCart}>{`Add to cart — ${total}`}</Button>
          </>
        ) : (
          <>
            <AvailabilityBadge isAvailable={false} />
            <Button isDisabled>Sold out this week</Button>
          </>
        )}
      </div>
    </main>
  );
}
