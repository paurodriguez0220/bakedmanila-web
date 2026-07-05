import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { QuantityStepper } from './quantity-stepper';

const meta: Meta<typeof QuantityStepper> = {
  component: QuantityStepper,
  title: 'Components/QuantityStepper',
  args: {
    value: 2,
    onChange: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof QuantityStepper>;

export const Default: Story = {};

export const AtMin: Story = {
  args: { value: 1 },
};

export const AtMax: Story = {
  args: { value: 20 },
};
