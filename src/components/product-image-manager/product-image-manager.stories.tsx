import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import type { AdminProductImage } from '../../api/admin-types';
import { ProductImageManager } from './product-image-manager';

const images: AdminProductImage[] = [
  { id: 1, url: 'https://placehold.co/200x200?text=Photo+1', sortOrder: 0 },
  { id: 2, url: 'https://placehold.co/200x200?text=Photo+2', sortOrder: 1 },
];

const meta: Meta<typeof ProductImageManager> = {
  component: ProductImageManager,
  title: 'Components/ProductImageManager',
  args: {
    productId: 1,
    images,
    onUpload: fn().mockResolvedValue(undefined),
    onDelete: fn().mockResolvedValue(undefined),
  },
};

export default meta;
type Story = StoryObj<typeof ProductImageManager>;

export const Default: Story = {};

export const Empty: Story = {
  args: {
    images: [],
  },
};

export const Uploading: Story = {
  args: {
    images: [],
    onUpload: fn(() => new Promise<void>(() => {})),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const file = new File(['x'], 'photo.png', { type: 'image/png' });

    await userEvent.upload(canvas.getByLabelText(/add photo/i), file);

    await expect(canvas.getByText(/uploading/i)).toBeInTheDocument();
  },
};
