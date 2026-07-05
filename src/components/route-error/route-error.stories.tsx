import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { RouteError } from './route-error';

const meta: Meta<typeof RouteError> = {
  component: RouteError,
  title: 'Components/RouteError',
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof RouteError>;

export const Default: Story = {};
