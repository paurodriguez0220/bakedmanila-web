import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { Button } from './button';

it('renders children', () => {
  render(<Button>Add to cart</Button>);

  expect(screen.getByRole('button', { name: 'Add to cart' })).toBeInTheDocument();
});

it('fires onClick when clicked', async () => {
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Add to cart</Button>);

  await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }));

  expect(onClick).toHaveBeenCalledOnce();
});

it('is disabled when isDisabled is true', () => {
  render(<Button isDisabled>Add to cart</Button>);

  expect(screen.getByRole('button', { name: 'Add to cart' })).toBeDisabled();
});

it('is disabled when isLoading is true', () => {
  render(<Button isLoading>Add to cart</Button>);

  expect(screen.getByRole('button')).toBeDisabled();
});

it('does not fire onClick when disabled', async () => {
  const onClick = vi.fn();
  render(
    <Button onClick={onClick} isDisabled>
      Add to cart
    </Button>,
  );

  await userEvent.click(screen.getByRole('button'));

  expect(onClick).not.toHaveBeenCalled();
});
