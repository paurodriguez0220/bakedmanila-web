import type { ReactElement } from 'react';

export interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  label?: string;
}

const DEFAULT_MIN = 1;
const DEFAULT_MAX = 20;
const DEFAULT_LABEL = 'Quantity';

export function QuantityStepper({
  value,
  min = DEFAULT_MIN,
  max = DEFAULT_MAX,
  onChange,
  label = DEFAULT_LABEL,
}: QuantityStepperProps): ReactElement {
  const isAtMin = value <= min;
  const isAtMax = value >= max;

  function handleDecrease(): void {
    if (!isAtMin) {
      onChange(value - 1);
    }
  }

  function handleIncrease(): void {
    if (!isAtMax) {
      onChange(value + 1);
    }
  }

  return (
    <div role="group" aria-label={label} className="flex items-center gap-3">
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={handleDecrease}
        disabled={isAtMin}
        className="min-h-11 min-w-11 rounded-full border-2 border-ink text-ink active:bg-ink/10 disabled:opacity-50"
      >
        −
      </button>
      <span className="font-display text-lg tabular-nums">{value}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={handleIncrease}
        disabled={isAtMax}
        className="min-h-11 min-w-11 rounded-full border-2 border-ink text-ink active:bg-ink/10 disabled:opacity-50"
      >
        +
      </button>
    </div>
  );
}
