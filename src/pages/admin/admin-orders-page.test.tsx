import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, vi } from 'vitest';
import { getAdminOrders, updateOrderPayment, updateOrderStatus } from '../../api/admin';
import type { AdminOrderDto } from '../../api/admin-types';
import { ApiError } from '../../api/client';
import { AdminOrdersPage } from './admin-orders-page';

vi.mock('../../api/admin');

const mockGetAdminOrders = vi.mocked(getAdminOrders);
const mockUpdateOrderStatus = vi.mocked(updateOrderStatus);
const mockUpdateOrderPayment = vi.mocked(updateOrderPayment);

const pendingOrder: AdminOrderDto = {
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

const confirmedOrder: AdminOrderDto = {
  ...pendingOrder,
  id: 2,
  orderNumber: 'BM-1002',
  status: 'Confirmed',
};

function renderOrdersPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AdminOrdersPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => vi.resetAllMocks());

it('shows a loading state while orders are fetching', () => {
  mockGetAdminOrders.mockReturnValue(new Promise(() => {}));

  renderOrdersPage();

  expect(screen.getByText(/loading/i)).toBeInTheDocument();
});

it('renders the fetched orders', async () => {
  mockGetAdminOrders.mockResolvedValue([pendingOrder, confirmedOrder]);

  renderOrdersPage();

  await waitFor(() => expect(screen.getByText('BM-1001')).toBeInTheDocument());
  expect(screen.getByText('BM-1002')).toBeInTheDocument();
  expect(mockGetAdminOrders).toHaveBeenCalledWith({});
});

it('shows the empty state when there are no orders', async () => {
  mockGetAdminOrders.mockResolvedValue([]);

  renderOrdersPage();

  expect(await screen.findByText('No orders yet — share the site!')).toBeInTheDocument();
});

it('refetches with the status param when a filter chip is selected', async () => {
  mockGetAdminOrders.mockResolvedValue([pendingOrder]);

  renderOrdersPage();

  await waitFor(() => expect(mockGetAdminOrders).toHaveBeenCalledWith({}));

  await userEvent.click(screen.getByRole('button', { name: 'Confirmed' }));

  await waitFor(() =>
    expect(mockGetAdminOrders).toHaveBeenCalledWith({ status: 'Confirmed' }),
  );
});

it('invalidates and rerenders orders after an advance mutation succeeds', async () => {
  mockGetAdminOrders.mockResolvedValueOnce([pendingOrder]);
  mockUpdateOrderStatus.mockResolvedValue({ ...pendingOrder, status: 'Confirmed' });
  mockGetAdminOrders.mockResolvedValueOnce([{ ...pendingOrder, status: 'Confirmed' }]);

  renderOrdersPage();

  await screen.findByText('BM-1001');

  await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  await waitFor(() => expect(mockUpdateOrderStatus).toHaveBeenCalledWith(1, 'Confirmed'));
  await waitFor(() => expect(mockGetAdminOrders).toHaveBeenCalledTimes(2));
});

it('calls updateOrderPayment with the toggled status when the payment button is clicked', async () => {
  mockGetAdminOrders.mockResolvedValue([pendingOrder]);
  mockUpdateOrderPayment.mockResolvedValue({ ...pendingOrder, paymentStatus: 'Paid' });

  renderOrdersPage();

  await screen.findByText('BM-1001');

  await userEvent.click(screen.getByRole('button', { name: 'Mark paid' }));

  await waitFor(() => expect(mockUpdateOrderPayment).toHaveBeenCalledWith(1, 'Paid'));
});

it('keeps order A disabled while its mutation is in flight even after order B starts one', async () => {
  mockGetAdminOrders.mockResolvedValue([pendingOrder, confirmedOrder]);

  let resolveOrderA!: (value: AdminOrderDto) => void;
  mockUpdateOrderStatus.mockImplementationOnce(
    () => new Promise<AdminOrderDto>((resolve) => (resolveOrderA = resolve)),
  );
  mockUpdateOrderStatus.mockImplementationOnce(() => new Promise<AdminOrderDto>(() => {}));

  renderOrdersPage();

  await screen.findByText('BM-1001');

  // Start a mutation on order A (Pending → Confirm) and leave it hanging.
  await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();

  // Start a second mutation on order B (Confirmed → Mark ready) while A is in flight.
  await userEvent.click(screen.getByRole('button', { name: 'Mark ready' }));

  // Order A must STILL be disabled — relying on the shared mutation's
  // isPending/variables (which only track the most recent call) would have
  // wrongly re-enabled it here.
  expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Mark ready' })).toBeDisabled();

  // Settle order A's request; its card re-enables while B stays in flight.
  resolveOrderA({ ...pendingOrder, status: 'Confirmed' });

  await waitFor(() => expect(screen.getByRole('button', { name: 'Confirm' })).toBeEnabled());
  expect(screen.getByRole('button', { name: 'Mark ready' })).toBeDisabled();
});

it('surfaces a page-level error banner on a 409 ApiError and clears it on the next action', async () => {
  mockGetAdminOrders.mockResolvedValue([pendingOrder]);
  mockUpdateOrderStatus.mockRejectedValueOnce(
    new ApiError(409, 'Conflict', 'Order was already updated by someone else'),
  );
  mockUpdateOrderStatus.mockResolvedValueOnce({ ...pendingOrder, status: 'Confirmed' });

  renderOrdersPage();

  await screen.findByText('BM-1001');

  await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Order was already updated by someone else',
  );

  await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
