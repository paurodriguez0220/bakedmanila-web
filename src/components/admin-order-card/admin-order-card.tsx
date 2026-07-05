import type { ReactElement } from 'react';
import type { AdminOrderDto, OrderStatus, PaymentStatus } from '../../api/admin-types';
import { NEXT_STATUSES } from '../../api/admin-types';
import { formatPeso } from '../../lib/money';
import { Button } from '../button/button';
import { StatusChip } from '../status-chip/status-chip';

export interface AdminOrderCardProps {
  order: AdminOrderDto;
  onAdvance: (id: number, status: OrderStatus) => void;
  onTogglePayment: (id: number, next: PaymentStatus) => void;
  isMutating?: boolean;
}

// Pending never appears as a next status (nothing transitions back to it),
// so it has no action label.
const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  Confirmed: 'Confirm',
  Ready: 'Mark ready',
  Completed: 'Complete',
  Cancelled: 'Cancel',
};

export function AdminOrderCard({
  order,
  onAdvance,
  onTogglePayment,
  isMutating = false,
}: AdminOrderCardProps): ReactElement {
  const nextStatuses = NEXT_STATUSES[order.status];
  const nextPaymentStatus: PaymentStatus = order.paymentStatus === 'Paid' ? 'Unpaid' : 'Paid';

  return (
    <article className="rounded-2xl bg-surface p-4 shadow-[0_2px_10px_rgba(20,18,16,0.07)]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-lg text-ink">{order.orderNumber}</span>
        <StatusChip status={order.status} />
        {order.isRush ? (
          <span className="rounded-full bg-gold-bright/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-gold-bright">
            [RUSH]
          </span>
        ) : null}
      </div>

      <p className="mt-3 font-medium text-ink">{order.customerName}</p>
      <a href={`tel:${order.phone}`} className="text-sm text-gold underline">
        {order.phone}
      </a>

      <dl className="mt-2 flex flex-col gap-1 text-sm text-taupe">
        <div className="flex justify-between gap-4">
          <dt>Preferred date</dt>
          <dd>{order.preferredDate}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Fulfillment</dt>
          <dd>{order.fulfillmentType}</dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-col gap-1 text-sm text-ink">
        {order.items.map((item) => (
          <p key={item.productName}>
            {item.quantity}× {item.productName}
          </p>
        ))}
      </div>

      <p className="mt-2 font-semibold text-gold">{formatPeso(order.subtotalCentavos)}</p>

      {order.notes ? (
        <details className="mt-2 text-sm text-taupe">
          <summary className="cursor-pointer font-medium text-ink">Notes</summary>
          <p className="mt-1">{order.notes}</p>
        </details>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-taupe/20 pt-3">
        <span className="text-sm font-medium text-ink">{order.paymentStatus}</span>
        <Button
          variant="outline"
          isDisabled={isMutating}
          onClick={() => onTogglePayment(order.id, nextPaymentStatus)}
        >
          {order.paymentStatus === 'Paid' ? 'Mark unpaid' : 'Mark paid'}
        </Button>
      </div>

      {nextStatuses.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {nextStatuses.map((status) => (
            <Button
              key={status}
              variant={status === 'Cancelled' ? 'outline' : 'primary'}
              isDisabled={isMutating}
              onClick={() => onAdvance(order.id, status)}
            >
              {ACTION_LABEL[status] ?? status}
            </Button>
          ))}
        </div>
      ) : null}
    </article>
  );
}
