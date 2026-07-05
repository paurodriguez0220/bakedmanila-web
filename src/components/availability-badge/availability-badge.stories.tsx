import type { Meta, StoryObj } from '@storybook/react-vite';
import { AvailabilityBadge } from './availability-badge';

const meta: Meta<typeof AvailabilityBadge> = {
  component: AvailabilityBadge,
  title: 'Components/AvailabilityBadge',
  args: {
    isAvailable: false,
  },
};

export default meta;
type Story = StoryObj<typeof AvailabilityBadge>;

export const Default: Story = {};

export const SoldOut: Story = {
  args: { isAvailable: false },
};

export const Available: Story = {
  args: { isAvailable: true },
};
