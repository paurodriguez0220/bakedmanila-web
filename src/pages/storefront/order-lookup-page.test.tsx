import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, vi } from 'vitest';
import { ApiError } from '../../api/client';
import { lookupOrder } from '../../api/orders';
import type { OrderDto } from '../../api/types';
import { OrderLookupPage } from './order-lookup-page';

vi.mock('../../api/orders');

const mockLookupOrder = vi.mocked(lookupOrder);

const order: OrderDto = {
  orderNumber: 'BM-0001',
  status: 'Confirmed',
  preferredDate: '2099-01-01',
  fulfillmentType: 'Pickup',
  subtotalCentavos: 28000,
  items: [{ productName: 'Classic Chip', unitPriceCentavos: 28000, quantity: 1 }],
};

beforeEach(() => {
  vi.resetAllMocks();
});

async function submitLookup() {
  await userEvent.type(screen.getByLabelText(/order number/i), 'BM-0001');
  await userEvent.type(screen.getByLabelText(/phone/i), '09171234567');
  await userEvent.click(screen.getByRole('button', { name: /find order/i }));
}

it('shows an inline error when no matching order is found', async () => {
  mockLookupOrder.mockRejectedValue(new ApiError(404, 'Order not found'));
  render(<OrderLookupPage />);

  await submitLookup();

  expect(
    await screen.findByText('No order found with that number and phone.'),
  ).toBeInTheDocument();
});

it('renders the order number and status timeline on success', async () => {
  mockLookupOrder.mockResolvedValue(order);
  render(<OrderLookupPage />);

  await submitLookup();

  expect(await screen.findByText('BM-0001')).toBeInTheDocument();
  expect(screen.getByText('Confirmed')).toBeInTheDocument();
  expect(mockLookupOrder).toHaveBeenCalledWith('BM-0001', '09171234567');
});
