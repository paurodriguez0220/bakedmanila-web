import type { Meta, StoryObj } from '@storybook/react-vite';
import { SiteFooter } from './site-footer';

const meta: Meta<typeof SiteFooter> = {
  component: SiteFooter,
  title: 'Components/SiteFooter',
};

export default meta;
type Story = StoryObj<typeof SiteFooter>;

export const Default: Story = {};
