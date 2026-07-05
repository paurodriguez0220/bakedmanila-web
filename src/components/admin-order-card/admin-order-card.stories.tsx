import type { Meta, StoryObj } from '@storybook/react-vite';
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

const meta: Meta<typeof AdminOrderCard> = {
  component: AdminOrderCard,
  title: 'Components/AdminOrderCard',
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
  args: {
    order: baseOrder,
    onAdvance: () => {},
    onTogglePayment: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof AdminOrderCard>;

export const Pending: Story = {};

export const Ready: Story = {
  args: {
    order: {
      ...baseOrder,
      status: 'Ready',
      paymentStatus: 'Paid',
    },
  },
};

export const Terminal: Story = {
  args: {
    order: { ...baseOrder, status: 'Completed', paymentStatus: 'Paid' },
  },
};

export const RushWithNotes: Story = {
  args: {
    order: {
      ...baseOrder,
      isRush: true,
      notes: 'Please pack in a gift box with a ribbon — birthday order.',
    },
  },
};
