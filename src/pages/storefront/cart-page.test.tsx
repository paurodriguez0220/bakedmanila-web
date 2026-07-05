import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { useCartStore } from '../../stores/cart';
import { CartPage } from './cart-page';

const chip = { slug: 'classic-chip', name: 'Classic Chip', priceCentavos: 28000 };
const loaf = { slug: 'banana-bread', name: 'Banana Bread', priceCentavos: 35000 };

function renderCartPage() {
  return render(
    <MemoryRouter>
      <CartPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  act(() => useCartStore.getState().clear());
});

it('shows an empty state with a way back to the menu when the cart is empty', () => {
  renderCartPage();

  expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /browse the menu/i })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /checkout/i })).not.toBeInTheDocument();
});

it('renders each line item and the subtotal', () => {
  act(() => {
    useCartStore.getState().addItem(chip, 2);
    useCartStore.getState().addItem(loaf, 1);
  });

  renderCartPage();

  expect(screen.getByText('Classic Chip')).toBeInTheDocument();
  expect(screen.getByText('Banana Bread')).toBeInTheDocument();
  expect(screen.getByTestId('cart-subtotal')).toHaveTextContent('₱910.00');
  expect(
    screen.getByText("Delivery is arranged after you order — we'll message you."),
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Checkout' })).toBeInTheDocument();
});

it('updates the subtotal when a line quantity changes', async () => {
  act(() => {
    useCartStore.getState().addItem(chip, 1);
  });

  renderCartPage();

  expect(screen.getByTestId('cart-subtotal')).toHaveTextContent('₱280.00');

  await userEvent.click(screen.getByRole('button', { name: /increase quantity/i }));

  expect(screen.getByTestId('cart-subtotal')).toHaveTextContent('₱560.00');
});

it('removes a line item when its remove button is clicked', async () => {
  act(() => {
    useCartStore.getState().addItem(chip, 1);
    useCartStore.getState().addItem(loaf, 1);
  });

  renderCartPage();

  await userEvent.click(screen.getByRole('button', { name: 'Remove Classic Chip' }));

  expect(screen.queryByText('Classic Chip')).not.toBeInTheDocument();
  expect(screen.getByText('Banana Bread')).toBeInTheDocument();
});
