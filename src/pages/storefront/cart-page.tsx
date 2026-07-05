import type { ReactElement } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../../components/button/button';
import { CartLine } from '../../components/cart-line/cart-line';
import { PageState } from '../../components/page-state/page-state';
import { formatPeso } from '../../lib/money';
import { selectSubtotalCentavos, useCartStore } from '../../stores/cart';

const EMPTY_MESSAGE = "Your cart is empty — let's fix that.";
const DELIVERY_NOTE = "Delivery is arranged after you order — we'll message you.";

export function CartPage(): ReactElement {
  const navigate = useNavigate();
  const items = useCartStore((state) => state.items);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const subtotalCentavos = useCartStore(selectSubtotalCentavos);

  if (items.length === 0) {
    return (
      <main className="flex flex-col items-center gap-4 px-6 py-12 text-center">
        <PageState variant="empty" message={EMPTY_MESSAGE} />
        <Button onClick={() => navigate('/')}>Browse the menu</Button>
      </main>
    );
  }

  return (
    <main className="px-6 py-12 pb-28">
      <h1 className="font-display text-3xl text-ink">Cart</h1>

      <div className="mt-6 flex flex-col gap-4">
        {items.map((item) => (
          <CartLine key={item.slug} item={item} onQuantityChange={setQuantity} onRemove={removeItem} />
        ))}
      </div>

      <div className="mt-6 flex items-baseline justify-between font-display text-xl text-ink">
        <span>Subtotal</span>
        <span data-testid="cart-subtotal">{formatPeso(subtotalCentavos)}</span>
      </div>

      <p className="mt-2 text-sm text-taupe">{DELIVERY_NOTE}</p>

      <div className="sticky bottom-0 -mx-6 mt-8 bg-cream px-6 pt-4 pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_10px_rgba(20,18,16,0.07)]">
        <Button className="w-full" onClick={() => navigate('/checkout')}>
          Checkout
        </Button>
      </div>
    </main>
  );
}
