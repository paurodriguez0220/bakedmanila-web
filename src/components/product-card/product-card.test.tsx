import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import type { ProductDto } from '../../api/types';
import { ProductCard } from './product-card';

const baseProduct: ProductDto = {
  slug: 'classic-chip',
  name: 'Classic Chip',
  description: 'A classic chocolate chip cookie.',
  priceCentavos: 28000,
  isAvailable: true,
  images: [{ url: '/images/classic-chip.jpg' }],
};

function renderCard(product: ProductDto) {
  return render(
    <MemoryRouter>
      <ProductCard product={product} />
    </MemoryRouter>,
  );
}

it('renders the product name', () => {
  renderCard(baseProduct);

  expect(screen.getByText('Classic Chip')).toBeInTheDocument();
});

it('renders the formatted price', () => {
  renderCard(baseProduct);

  expect(screen.getByText('₱280.00')).toBeInTheDocument();
});

it('renders the image with alt text set to the product name', () => {
  renderCard(baseProduct);

  expect(screen.getByRole('img', { name: 'Classic Chip' })).toHaveAttribute(
    'src',
    '/images/classic-chip.jpg',
  );
});

it('shows the sold-out badge when the product is unavailable', () => {
  renderCard({ ...baseProduct, isAvailable: false });

  expect(screen.getByText(/sold out this week/i)).toBeInTheDocument();
});

it('links to the product detail page', () => {
  renderCard(baseProduct);

  expect(screen.getByRole('link')).toHaveAttribute('href', '/products/classic-chip');
});
