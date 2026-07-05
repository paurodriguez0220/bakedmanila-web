import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, vi } from 'vitest';
import { ApiError } from '../../api/client';
import { placeOrder } from '../../api/orders';
import type { OrderDto } from '../../api/types';
import { useCartStore } from '../../stores/cart';
import { CheckoutPage } from './checkout-page';

vi.mock('../../api/orders');

const mockPlaceOrder = vi.mocked(placeOrder);

const chip = { slug: 'classic-chip', name: 'Classic Chip', priceCentavos: 28000 };
const FUTURE_DATE = '2099-01-01';

const order: OrderDto = {
  orderNumber: 'BM-0001',
  status: 'Pending',
  preferredDate: FUTURE_DATE,
  fulfillmentType: 'Pickup',
  subtotalCentavos: 56000,
  items: [{ productName: 'Classic Chip', unitPriceCentavos: 28000, quantity: 2 }],
};

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-probe">{location.pathname}</div>;
}

function renderCheckoutPage() {
  return render(
    <MemoryRouter initialEntries={['/checkout']}>
      <Routes>
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/cart" element={<LocationProbe />} />
        <Route path="/order-placed" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  act(() => useCartStore.getState().clear());
});

async function fillRequiredFields(phone: string) {
  await userEvent.type(screen.getByLabelText(/^name$/i), 'Juana Dela Cruz');
  await userEvent.type(screen.getByLabelText(/^phone$/i), phone);
  fireEvent.change(screen.getByLabelText(/preferred date/i), { target: { value: FUTURE_DATE } });
}

it('redirects to the cart when the cart is empty', () => {
  renderCheckoutPage();

  expect(screen.getByTestId('location-probe')).toHaveTextContent('/cart');
});

it('renders all the checkout fields when the cart has items', () => {
  act(() => useCartStore.getState().addItem(chip, 1));

  renderCheckoutPage();

  expect(screen.getByLabelText(/^name$/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/^phone$/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/messenger/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/preferred date/i)).toBeInTheDocument();
  expect(screen.getByRole('group', { name: /fulfillment/i })).toBeInTheDocument();
  expect(screen.getByRole('group', { name: /payment/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /place order/i })).toBeInTheDocument();
});

it('shows a validation message for an invalid phone number and does not submit', async () => {
  act(() => useCartStore.getState().addItem(chip, 1));
  renderCheckoutPage();

  await fillRequiredFields('12345');
  await userEvent.click(screen.getByRole('button', { name: /place order/i }));

  expect(await screen.findByText(/PH mobile number/i)).toBeInTheDocument();
  expect(mockPlaceOrder).not.toHaveBeenCalled();
});

it('marks the phone field invalid and links it to the visible error message', async () => {
  act(() => useCartStore.getState().addItem(chip, 1));
  renderCheckoutPage();

  await fillRequiredFields('12345');
  await userEvent.click(screen.getByRole('button', { name: /place order/i }));

  const errorMessage = await screen.findByText(/PH mobile number/i);
  const phoneInput = screen.getByLabelText(/^phone$/i);

  expect(phoneInput).toHaveAttribute('aria-invalid', 'true');
  expect(phoneInput).toHaveAttribute('aria-describedby', errorMessage.id);
  expect(errorMessage.id).toBe('phone-error');
});

it('submits the seeded cart, clears it, and navigates to order-placed on success', async () => {
  act(() => useCartStore.getState().addItem(chip, 2));
  mockPlaceOrder.mockResolvedValue(order);
  renderCheckoutPage();

  await fillRequiredFields('09171234567');
  await userEvent.click(screen.getByRole('button', { name: /place order/i }));

  await waitFor(() =>
    expect(mockPlaceOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [{ productSlug: 'classic-chip', quantity: 2 }],
        customerName: 'Juana Dela Cruz',
        phone: '09171234567',
        email: undefined,
        messengerHandle: undefined,
        notes: undefined,
        preferredDate: FUTURE_DATE,
        isRush: false,
        fulfillmentType: 'Pickup',
        paymentMethod: 'ManualGcash',
      }),
    ),
  );

  expect(useCartStore.getState().items).toEqual([]);
  await waitFor(() => expect(screen.getByTestId('location-probe')).toHaveTextContent('/order-placed'));
});

it('shows the joined field errors from an ApiError and keeps the cart', async () => {
  act(() => useCartStore.getState().addItem(chip, 1));
  mockPlaceOrder.mockRejectedValue(
    new ApiError(400, 'Bad request', undefined, { phone: ['Invalid PH number'] }),
  );
  renderCheckoutPage();

  await fillRequiredFields('09171234567');
  await userEvent.click(screen.getByRole('button', { name: /place order/i }));

  expect(await screen.findByText(/Invalid PH number/i)).toBeInTheDocument();
  expect(useCartStore.getState().items).toHaveLength(1);
});

it('shows the friendly rate-limit message for a 429 response', async () => {
  act(() => useCartStore.getState().addItem(chip, 1));
  mockPlaceOrder.mockRejectedValue(new ApiError(429, 'Too many requests'));
  renderCheckoutPage();

  await fillRequiredFields('09171234567');
  await userEvent.click(screen.getByRole('button', { name: /place order/i }));

  expect(
    await screen.findByText(/please wait a few minutes — too many orders from this connection/i),
  ).toBeInTheDocument();
});
