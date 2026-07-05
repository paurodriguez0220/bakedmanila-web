import type { ReactElement, ReactNode } from 'react';

export interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  variant?: 'primary' | 'outline';
  isDisabled?: boolean;
  isLoading?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'rounded-full bg-ink text-cream px-6 min-h-11 font-medium active:bg-ink/80 disabled:opacity-50',
  outline: 'rounded-full border-2 border-ink text-ink px-6 min-h-11 active:bg-ink/10 disabled:opacity-50',
};

export function Button({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  isDisabled = false,
  isLoading = false,
  className,
}: ButtonProps): ReactElement {
  const classes = [VARIANT_CLASSES[variant], className].filter(Boolean).join(' ');

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled || isLoading}
      aria-busy={isLoading}
      className={classes}
    >
      {children}
      {isLoading ? (
        <span aria-hidden="true" className="ml-1">
          …
        </span>
      ) : null}
    </button>
  );
}
