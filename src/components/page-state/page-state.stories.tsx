import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { PageState } from './page-state';

const meta: Meta<typeof PageState> = {
  component: PageState,
  title: 'Components/PageState',
  args: {
    variant: 'loading',
  },
};

export default meta;
type Story = StoryObj<typeof PageState>;

export const Loading: Story = {
  args: { variant: 'loading' },
};

export const ErrorWithRetry: Story = {
  args: {
    variant: 'error',
    message: 'Something went wrong.',
    onRetry: fn(),
  },
};

export const Empty: Story = {
  args: {
    variant: 'empty',
    message: 'Nothing in the oven right now — check back Monday!',
  },
};
