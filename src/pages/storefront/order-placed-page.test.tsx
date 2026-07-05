import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import type { OrderDto } from '../../api/types';
import { OrderPlacedPage } from './order-placed-page';

const order: OrderDto = {
  orderNumber: 'BM-0001',
  status: 'Pending',
  preferredDate: '2099-01-01',
  fulfillmentType: 'Pickup',
  subtotalCentavos: 56000,
  items: [{ productName: 'Classic Chip', unitPriceCentavos: 28000, quantity: 2 }],
};

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-probe">{location.pathname}</div>;
}

function renderOrderPlacedPage(state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/order-placed', state }]}>
      <Routes>
        <Route path="/order-placed" element={<OrderPlacedPage />} />
        <Route path="/" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

it('redirects to / when there is no navigation state', () => {
  renderOrderPlacedPage();

  expect(screen.getByTestId('location-probe')).toHaveTextContent('/');
});

it('renders the order number, phone, and payment-method confirmation copy', () => {
  renderOrderPlacedPage({ order, phone: '09171234567', paymentMethod: 'Cod' });

  expect(screen.getByText('BM-0001')).toBeInTheDocument();
  expect(screen.getByText(/09171234567/)).toBeInTheDocument();
  expect(screen.getByText(/confirm payment \(cash\)/i)).toBeInTheDocument();
});
