import type { ReactElement } from 'react';
import type { OrderStatus } from '../../api/admin-types';

export interface StatusChipProps {
  status: OrderStatus;
}

const BASE_CLASS =
  'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide';

// red-700 is a Tailwind stock color, not a DESIGN.md token — used here as the sole
// exception because the token palette has no red for a destructive/cancelled state.
const STATUS_CLASSES: Record<OrderStatus, string> = {
  Pending: 'bg-taupe/15 text-taupe',
  Confirmed: 'bg-gold/15 text-gold',
  Ready: 'bg-gold-bright/20 text-gold-bright',
  Completed: 'bg-ink/10 text-ink',
  Cancelled: 'border border-red-700 text-red-700',
};

export function StatusChip({ status }: StatusChipProps): ReactElement {
  return <span className={`${BASE_CLASS} ${STATUS_CLASSES[status]}`}>{status}</span>;
}
