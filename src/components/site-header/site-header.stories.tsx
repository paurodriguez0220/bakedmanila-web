import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { useCartStore } from '../../stores/cart';
import { SiteHeader } from './site-header';

const meta: Meta<typeof SiteHeader> = {
  component: SiteHeader,
  title: 'Components/SiteHeader',
  decorators: [
    (Story): ReactElement => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof SiteHeader>;

export const Default: Story = {
  decorators: [
    (Story): ReactElement => {
      useCartStore.getState().clear();
      return <Story />;
    },
  ],
};

export const WithItems: Story = {
  decorators: [
    (Story): ReactElement => {
      useCartStore.getState().clear();
      useCartStore.getState().addItem({ slug: 'classic-chip', name: 'Classic Chip', priceCentavos: 28000 }, 3);
      return <Story />;
    },
  ],
};
