import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatusChip } from './status-chip';

const meta: Meta<typeof StatusChip> = {
  component: StatusChip,
  title: 'Components/StatusChip',
  args: {
    status: 'Pending',
  },
};

export default meta;
type Story = StoryObj<typeof StatusChip>;

export const Pending: Story = {
  args: { status: 'Pending' },
};

export const Confirmed: Story = {
  args: { status: 'Confirmed' },
};

export const Ready: Story = {
  args: { status: 'Ready' },
};

export const Completed: Story = {
  args: { status: 'Completed' },
};

export const Cancelled: Story = {
  args: { status: 'Cancelled' },
};
