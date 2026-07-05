import type { ReactElement } from 'react';
import { Button } from '../button/button';

export interface PageStateProps {
  variant: 'loading' | 'error' | 'empty';
  message?: string;
  onRetry?: () => void;
}

const DEFAULT_MESSAGE: Record<PageStateProps['variant'], string> = {
  loading: 'Loading…',
  error: 'Something went wrong.',
  empty: 'Nothing to show right now.',
};

export function PageState({ variant, message, onRetry }: PageStateProps): ReactElement {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      <p className="text-taupe">{message ?? DEFAULT_MESSAGE[variant]}</p>
      {variant === 'error' && onRetry ? <Button onClick={onRetry}>Retry</Button> : null}
    </div>
  );
}
