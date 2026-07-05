import type { ReactElement } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import type { OrderDto } from '../../api/types';
import { formatPeso } from '../../lib/money';

interface OrderPlacedState {
  order: OrderDto;
  phone?: string;
}

export function OrderPlacedPage(): ReactElement {
  const location = useLocation();
  const state = location.state as OrderPlacedState | null;

  if (!state?.order) {
    return <Navigate to="/" replace />;
  }

  const { order, phone } = state;

  return (
    <main className="flex flex-col items-center gap-6 px-6 py-12 text-center">
      <h1 className="font-display text-4xl text-ink">Thank you!</h1>

      <div className="rounded-2xl border-2 border-gold bg-surface px-6 py-4">
        <p className="text-sm text-taupe">Order number</p>
        <p className="font-display text-2xl text-ink">{order.orderNumber}</p>
      </div>

      <div className="w-full max-w-sm rounded-2xl bg-surface p-4 text-left">
        <div className="flex flex-col gap-1">
          {order.items.map((item) => (
            <div key={item.productName} className="flex justify-between text-sm text-ink">
              <span>
                {item.productName} × {item.quantity}
              </span>
              <span>{formatPeso(item.unitPriceCentavos * item.quantity)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between font-display text-lg text-ink">
          <span>Total</span>
          <span>{formatPeso(order.subtotalCentavos)}</span>
        </div>
      </div>

      {phone ? (
        <p className="text-taupe">{`We'll message you on ${phone} to confirm payment (GCash) and timing.`}</p>
      ) : null}

      <Link to="/orders/lookup" className="font-medium text-gold underline">
        Track your order
      </Link>
    </main>
  );
}
