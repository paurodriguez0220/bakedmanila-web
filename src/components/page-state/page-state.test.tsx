import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { PageState } from './page-state';

it('renders a loading message', () => {
  render(<PageState variant="loading" />);

  expect(screen.getByText(/loading/i)).toBeInTheDocument();
});

it('renders the provided message', () => {
  render(<PageState variant="empty" message="Nothing in the oven right now — check back Monday!" />);

  expect(screen.getByText(/nothing in the oven/i)).toBeInTheDocument();
});

it('renders a retry button for the error variant and fires onRetry when clicked', async () => {
  const onRetry = vi.fn();
  render(<PageState variant="error" message="Something went wrong." onRetry={onRetry} />);

  await userEvent.click(screen.getByRole('button', { name: /retry/i }));

  expect(onRetry).toHaveBeenCalledOnce();
});

it('does not render a retry button when onRetry is not provided', () => {
  render(<PageState variant="error" message="Something went wrong." />);

  expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
});
