import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { CartItem } from '../../stores/cart';
import { CartLine } from './cart-line';

const baseItem: CartItem = {
  slug: 'classic-chip',
  name: 'Classic Chip',
  priceCentavos: 28000,
  quantity: 2,
};

const meta: Meta<typeof CartLine> = {
  component: CartLine,
  title: 'Components/CartLine',
  args: {
    item: baseItem,
    onQuantityChange: fn(),
    onRemove: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof CartLine>;

export const Default: Story = {};

export const LongName: Story = {
  args: {
    item: { ...baseItem, name: 'Double Chocolate Chunk Banana Walnut Loaf' },
  },
};
