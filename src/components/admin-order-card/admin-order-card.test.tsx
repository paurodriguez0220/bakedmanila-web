import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { AdminOrderDto } from '../../api/admin-types';
import { AdminOrderCard } from './admin-order-card';

const baseOrder: AdminOrderDto = {
  id: 1,
  orderNumber: 'BM-1001',
  status: 'Pending',
  customerName: 'Jane Dela Cruz',
  phone: '+639171234567',
  preferredDate: '2026-07-10',
  isRush: false,
  fulfillmentType: 'Pickup',
  paymentMethod: 'ManualGcash',
  paymentStatus: 'Unpaid',
  subtotalCentavos: 56000,
  createdAt: '2026-07-01T00:00:00Z',
  items: [{ productName: 'Classic Chip', unitPriceCentavos: 28000, quantity: 2 }],
};

function noop() {}

it('renders the customer name and a tel: link for the phone', () => {
  render(<AdminOrderCard order={baseOrder} onAdvance={noop} onTogglePayment={noop} />);

  expect(screen.getByText('Jane Dela Cruz')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: baseOrder.phone })).toHaveAttribute(
    'href',
    `tel:${baseOrder.phone}`,
  );
});

it('renders an items summary line and the formatted subtotal', () => {
  render(<AdminOrderCard order={baseOrder} onAdvance={noop} onTogglePayment={noop} />);

  expect(screen.getByText('2× Classic Chip')).toBeInTheDocument();
  expect(screen.getByText('₱560.00')).toBeInTheDocument();
});

it('shows Confirm and Cancel actions for a Pending order', () => {
  render(<AdminOrderCard order={baseOrder} onAdvance={noop} onTogglePayment={noop} />);

  expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
});

it('shows no action buttons for a terminal (Completed) order', () => {
  render(
    <AdminOrderCard
      order={{ ...baseOrder, status: 'Completed' }}
      onAdvance={noop}
      onTogglePayment={noop}
    />,
  );

  expect(screen.queryByRole('button', { name: 'Confirm' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Complete' })).not.toBeInTheDocument();
});

it('calls onAdvance with the order id and next status when an action is clicked', async () => {
  const onAdvance = vi.fn();
  render(<AdminOrderCard order={baseOrder} onAdvance={onAdvance} onTogglePayment={noop} />);

  await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(onAdvance).toHaveBeenCalledWith(1, 'Confirmed');
});

it('calls onTogglePayment with the order id and the opposite payment status', async () => {
  const onTogglePayment = vi.fn();
  render(<AdminOrderCard order={baseOrder} onAdvance={noop} onTogglePayment={onTogglePayment} />);

  await userEvent.click(screen.getByRole('button', { name: 'Mark paid' }));

  expect(onTogglePayment).toHaveBeenCalledWith(1, 'Paid');
});

it('shows "Mark unpaid" for an already-paid order', () => {
  render(
    <AdminOrderCard
      order={{ ...baseOrder, paymentStatus: 'Paid' }}
      onAdvance={noop}
      onTogglePayment={noop}
    />,
  );

  expect(screen.getByRole('button', { name: 'Mark unpaid' })).toBeInTheDocument();
});

it('disables action and payment buttons when isMutating is true', () => {
  render(<AdminOrderCard order={baseOrder} onAdvance={noop} onTogglePayment={noop} isMutating />);

  expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Mark paid' })).toBeDisabled();
});

it('shows the [RUSH] badge and collapsed notes for a rush order with notes', () => {
  render(
    <AdminOrderCard
      order={{ ...baseOrder, isRush: true, notes: 'Extra sprinkles please' }}
      onAdvance={noop}
      onTogglePayment={noop}
    />,
  );

  expect(screen.getByText('[RUSH]')).toBeInTheDocument();
  expect(screen.getByText('Notes')).toBeInTheDocument();
  expect(screen.getByText('Extra sprinkles please')).toBeInTheDocument();
});

it('does not render notes when absent', () => {
  render(<AdminOrderCard order={baseOrder} onAdvance={noop} onTogglePayment={noop} />);

  expect(screen.queryByText('Notes')).not.toBeInTheDocument();
});
