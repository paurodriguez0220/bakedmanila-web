import type { ReactElement } from 'react';
import { formatPeso } from '../../lib/money';
import type { CartItem } from '../../stores/cart';
import { QuantityStepper } from '../quantity-stepper/quantity-stepper';

export interface CartLineProps {
  item: CartItem;
  onQuantityChange: (slug: string, quantity: number) => void;
  onRemove: (slug: string) => void;
}

export function CartLine({ item, onQuantityChange, onRemove }: CartLineProps): ReactElement {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-surface p-4">
      <div className="flex-1">
        <p className="font-display text-ink">{item.name}</p>
        <p className="text-sm text-taupe">{formatPeso(item.priceCentavos)} each</p>
        <div className="mt-3">
          <QuantityStepper
            value={item.quantity}
            onChange={(quantity) => onQuantityChange(item.slug, quantity)}
            label={`${item.name} quantity`}
          />
        </div>
      </div>
      <div className="flex flex-col items-end gap-3">
        <span className="font-semibold text-gold">{formatPeso(item.priceCentavos * item.quantity)}</span>
        <button
          type="button"
          aria-label={`Remove ${item.name}`}
          onClick={() => onRemove(item.slug)}
          className="min-h-11 text-sm text-taupe underline active:text-ink"
        >
          Remove
        </button>
      </div>
    </div>
  );
}
