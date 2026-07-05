import type { FormEvent, ReactElement } from 'react';
import { useState } from 'react';
import { ApiError } from '../../api/client';
import { lookupOrder } from '../../api/orders';
import type { OrderDto } from '../../api/types';
import { Button } from '../../components/button/button';
import { formatPeso } from '../../lib/money';

const NOT_FOUND_MESSAGE = 'No order found with that number and phone.';
const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const STATUS_STEPS = ['Pending', 'Confirmed', 'Ready', 'Completed'] as const;

const FIELD_CLASS = 'min-h-11 rounded-xl border border-taupe/40 bg-surface px-3 text-ink';
const LABEL_CLASS = 'text-sm font-medium text-ink';

interface StatusTimelineProps {
  status: string;
}

function StatusTimeline({ status }: StatusTimelineProps): ReactElement {
  if (status === 'Cancelled') {
    return <p className="mt-4 font-medium text-red-700">Cancelled</p>;
  }

  const currentIndex = STATUS_STEPS.indexOf(status as (typeof STATUS_STEPS)[number]);

  return (
    <ol className="mt-4 flex gap-2">
      {STATUS_STEPS.map((step, index) => (
        <li
          key={step}
          className={`flex-1 rounded-full px-2 py-1 text-center text-xs font-medium ${
            index <= currentIndex ? 'bg-gold text-cream' : 'bg-cream text-taupe'
          }`}
        >
          {step}
        </li>
      ))}
    </ol>
  );
}

export function OrderLookupPage(): ReactElement {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<OrderDto | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setError(undefined);
    setOrder(undefined);
    setIsLoading(true);

    try {
      const result = await lookupOrder(orderNumber, phone);
      setOrder(result);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError(NOT_FOUND_MESSAGE);
      } else {
        setError(GENERIC_ERROR_MESSAGE);
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="px-6 py-12">
      <h1 className="font-display text-3xl text-ink">Find my order</h1>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="orderNumber" className={LABEL_CLASS}>
            Order number
          </label>
          <input
            id="orderNumber"
            type="text"
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value)}
            className={FIELD_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="phone" className={LABEL_CLASS}>
            Phone
          </label>
          <input
            id="phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className={FIELD_CLASS}
          />
        </div>

        {error ? (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <Button type="submit" isLoading={isLoading}>
          Find order
        </Button>
      </form>

      {order ? (
        <div className="mt-8 rounded-2xl bg-surface p-4">
          <p className="font-display text-xl text-ink">{order.orderNumber}</p>
          <StatusTimeline status={order.status} />
          <div className="mt-4 flex flex-col gap-1">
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
      ) : null}
    </main>
  );
}
