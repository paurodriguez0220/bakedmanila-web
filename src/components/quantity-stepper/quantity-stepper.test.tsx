import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { QuantityStepper } from './quantity-stepper';

it('increments and decrements within bounds', async () => {
  const onChange = vi.fn();
  render(<QuantityStepper value={2} onChange={onChange} />);

  await userEvent.click(screen.getByRole('button', { name: /increase/i }));
  expect(onChange).toHaveBeenLastCalledWith(3);
  await userEvent.click(screen.getByRole('button', { name: /decrease/i }));
  expect(onChange).toHaveBeenLastCalledWith(1);
});

it('disables decrease at min', () => {
  render(<QuantityStepper value={1} onChange={vi.fn()} />);
  expect(screen.getByRole('button', { name: /decrease/i })).toBeDisabled();
});

it('disables increase at max', () => {
  render(<QuantityStepper value={20} onChange={vi.fn()} />);
  expect(screen.getByRole('button', { name: /increase/i })).toBeDisabled();
});

it('respects custom min and max', () => {
  const onChange = vi.fn();
  render(<QuantityStepper value={5} min={5} max={5} onChange={onChange} />);

  expect(screen.getByRole('button', { name: /decrease/i })).toBeDisabled();
  expect(screen.getByRole('button', { name: /increase/i })).toBeDisabled();
});

it('displays the current value', () => {
  render(<QuantityStepper value={7} onChange={vi.fn()} />);
  expect(screen.getByText('7')).toBeInTheDocument();
});

it('applies a custom aria-label', () => {
  render(<QuantityStepper value={2} onChange={vi.fn()} label="Boxes" />);
  expect(screen.getByRole('group', { name: 'Boxes' })).toBeInTheDocument();
});

it('defaults the aria-label to Quantity', () => {
  render(<QuantityStepper value={2} onChange={vi.fn()} />);
  expect(screen.getByRole('group', { name: 'Quantity' })).toBeInTheDocument();
});
