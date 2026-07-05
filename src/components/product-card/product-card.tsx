import type { ReactElement } from 'react';
import { Link } from 'react-router';
import type { ProductDto } from '../../api/types';
import { formatPeso } from '../../lib/money';
import { AvailabilityBadge } from '../availability-badge/availability-badge';

export interface ProductCardProps {
  product: ProductDto;
}

export function ProductCard({ product }: ProductCardProps): ReactElement {
  const [image] = product.images;
  const dimClass = product.isAvailable ? '' : 'opacity-60';

  return (
    <Link
      to={`/products/${product.slug}`}
      className="block overflow-hidden rounded-2xl bg-surface shadow-[0_2px_10px_rgba(20,18,16,0.07)] active:scale-[0.99]"
    >
      {image ? (
        <img src={image.url} alt={product.name} className={`aspect-square w-full object-cover ${dimClass}`} />
      ) : (
        <div
          role="img"
          aria-label={product.name}
          className={`flex aspect-square w-full items-center justify-center bg-cream text-4xl ${dimClass}`}
        >
          🍪
        </div>
      )}
      <div className="flex flex-col items-start gap-1 p-3">
        <span className="font-display text-ink">{product.name}</span>
        <span className="font-semibold text-gold">{formatPeso(product.priceCentavos)}</span>
        <AvailabilityBadge isAvailable={product.isAvailable} />
      </div>
    </Link>
  );
}
