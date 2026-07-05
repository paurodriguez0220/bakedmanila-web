import type { ReactElement } from 'react';

export interface AvailabilityBadgeProps {
  isAvailable: boolean;
}

export function AvailabilityBadge({ isAvailable }: AvailabilityBadgeProps): ReactElement | null {
  if (isAvailable) {
    return null;
  }

  return (
    <span className="rounded-full bg-gold-bright/20 text-gold px-3 py-1 text-xs font-semibold tracking-wide uppercase">
      Sold out this week
    </span>
  );
}
