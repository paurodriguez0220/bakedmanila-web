import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import type { AdminProductImage } from '../../api/admin-types';
import type { ProductFormInitialValues } from './product-form-modal';
import { ProductFormModal } from './product-form-modal';

const editValues: ProductFormInitialValues = {
  id: 7,
  name: 'Ube Crinkles',
  slug: 'ube-crinkles',
  description: 'Soft ube cookies rolled in powdered sugar.',
  priceCentavos: 28000,
  isAvailable: true,
  sortOrder: 2,
};

const editImages: AdminProductImage[] = [
  { id: 1, url: 'https://placehold.co/200x200?text=Ube', sortOrder: 0 },
];

const meta: Meta<typeof ProductFormModal> = {
  component: ProductFormModal,
  title: 'Components/ProductFormModal',
  args: {
    onSave: fn().mockResolvedValue(undefined),
    onClose: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof ProductFormModal>;

export const Default: Story = {};

export const EditMode: Story = {
  args: {
    initialValues: editValues,
    images: editImages,
    onUploadImage: fn().mockResolvedValue(undefined),
    onDeleteImage: fn().mockResolvedValue(undefined),
  },
};

export const EditWithDelete: Story = {
  args: {
    initialValues: editValues,
    onDelete: fn().mockResolvedValue(undefined),
    images: editImages,
    onUploadImage: fn().mockResolvedValue(undefined),
    onDeleteImage: fn().mockResolvedValue(undefined),
  },
};

export const ConfirmDelete: Story = {
  args: {
    initialValues: editValues,
    onDelete: fn().mockResolvedValue(undefined),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /delete product/i }));
    await expect(canvas.getByRole('button', { name: /yes, delete/i })).toBeInTheDocument();
  },
};
