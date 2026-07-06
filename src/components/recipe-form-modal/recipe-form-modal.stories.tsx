import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { RecipeFormInitialValues } from './recipe-form-modal';
import { RecipeFormModal } from './recipe-form-modal';

const editValues: RecipeFormInitialValues = {
  id: 7,
  name: 'Chocolate Chip',
  yieldPerBatch: 8,
  notes: '## Steps\n1. Cream **butter** and sugar\n2. Chill 30 mins',
  productId: 3,
  ingredients: [
    { name: 'Flour', quantity: 250, unit: 'g' },
    { name: 'Butter', quantity: 115, unit: 'g' },
    { name: 'Eggs', quantity: 1 },
  ],
};

const meta: Meta<typeof RecipeFormModal> = {
  component: RecipeFormModal,
  title: 'Components/RecipeFormModal',
  args: {
    productOptions: [
      { id: 3, name: 'Choc Chip Cookies' },
      { id: 4, name: 'Banana Bread' },
    ],
    onSave: fn().mockResolvedValue(undefined),
    onClose: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof RecipeFormModal>;

export const Default: Story = {};

export const EditMode: Story = {
  args: {
    initialValues: editValues,
    onDelete: fn().mockResolvedValue(undefined),
  },
};
