import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { CartItem } from '../../stores/cart';
import { CartLine } from './cart-line';

const item: CartItem = {
  slug: 'classic-chip',
  name: 'Classic Chip',
  priceCentavos: 28000,
  quantity: 2,
};

it('renders the name, unit price, and line total', () => {
  render(<CartLine item={item} onQuantityChange={vi.fn()} onRemove={vi.fn()} />);

  expect(screen.getByText('Classic Chip')).toBeInTheDocument();
  expect(screen.getByText('₱280.00 each')).toBeInTheDocument();
  expect(screen.getByText('₱560.00')).toBeInTheDocument();
});

it('calls onQuantityChange with the slug and new quantity when the stepper changes', async () => {
  const onQuantityChange = vi.fn();
  render(<CartLine item={item} onQuantityChange={onQuantityChange} onRemove={vi.fn()} />);

  await userEvent.click(screen.getByRole('button', { name: /increase quantity/i }));

  expect(onQuantityChange).toHaveBeenCalledWith('classic-chip', 3);
});

it('calls onRemove with the slug when the remove button is clicked', async () => {
  const onRemove = vi.fn();
  render(<CartLine item={item} onQuantityChange={vi.fn()} onRemove={onRemove} />);

  await userEvent.click(screen.getByRole('button', { name: 'Remove Classic Chip' }));

  expect(onRemove).toHaveBeenCalledWith('classic-chip');
});
