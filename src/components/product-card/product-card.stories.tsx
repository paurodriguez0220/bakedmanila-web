import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import type { ProductDto } from '../../api/types';
import { ProductCard } from './product-card';

const baseProduct: ProductDto = {
  slug: 'classic-chip',
  name: 'Classic Chip',
  description: 'A classic chocolate chip cookie, baked golden at the edges.',
  priceCentavos: 28000,
  isAvailable: true,
  images: [{ url: 'https://placehold.co/400x400/faf5ec/141210?text=Classic+Chip' }],
};

const meta: Meta<typeof ProductCard> = {
  component: ProductCard,
  title: 'Components/ProductCard',
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="max-w-[220px]">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
  args: {
    product: baseProduct,
  },
};

export default meta;
type Story = StoryObj<typeof ProductCard>;

export const Default: Story = {};

export const SoldOut: Story = {
  args: { product: { ...baseProduct, isAvailable: false } },
};

export const NoImage: Story = {
  args: { product: { ...baseProduct, images: [] } },
};
