import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, vi } from 'vitest';
import type { AdminProductImage } from '../../api/admin-types';
import { ApiError } from '../../api/client';
import {
  ProductFormModal,
  type ProductFormInitialValues,
} from './product-form-modal';

const editValues: ProductFormInitialValues = {
  id: 7,
  name: 'Ube Crinkles',
  slug: 'ube-crinkles',
  description: 'Soft ube cookies rolled in powdered sugar.',
  priceCentavos: 28000,
  isAvailable: true,
  sortOrder: 2,
};

it('renders the add-mode title with an empty form and no delete button', () => {
  render(<ProductFormModal onSave={vi.fn()} onClose={vi.fn()} />);

  expect(screen.getByRole('dialog', { name: 'Add product' })).toBeInTheDocument();
  expect(screen.getByLabelText(/name/i)).toHaveValue('');
  expect(screen.getByLabelText(/slug/i)).toHaveValue('');
  expect(screen.queryByRole('button', { name: /delete product/i })).not.toBeInTheDocument();
});

it('pre-fills the edit-mode form from initialValues without a flicker', () => {
  render(<ProductFormModal onSave={vi.fn()} onClose={vi.fn()} initialValues={editValues} />);

  expect(screen.getByRole('dialog', { name: 'Edit product' })).toBeInTheDocument();
  expect(screen.getByLabelText(/name/i)).toHaveValue('Ube Crinkles');
  expect(screen.getByLabelText(/slug/i)).toHaveValue('ube-crinkles');
  expect(screen.getByLabelText(/price/i)).toHaveValue(280);
});

it('auto-slugs from the name on blur only in add mode while the slug is untouched', async () => {
  const user = userEvent.setup();
  render(<ProductFormModal onSave={vi.fn()} onClose={vi.fn()} />);

  await user.type(screen.getByLabelText(/name/i), 'Choco Chip Cookies');
  await user.tab();

  expect(screen.getByLabelText(/slug/i)).toHaveValue('choco-chip-cookies');
});

it('does not overwrite a manually edited slug when the name is blurred again', async () => {
  const user = userEvent.setup();
  render(<ProductFormModal onSave={vi.fn()} onClose={vi.fn()} />);

  const slugField = screen.getByLabelText(/slug/i);
  await user.type(slugField, 'custom-slug');
  await user.click(screen.getByLabelText(/name/i));
  await user.type(screen.getByLabelText(/name/i), 'Choco Chip Cookies');
  await user.tab();

  expect(slugField).toHaveValue('custom-slug');
});

it('does not auto-slug in edit mode', async () => {
  const user = userEvent.setup();
  render(<ProductFormModal onSave={vi.fn()} onClose={vi.fn()} initialValues={editValues} />);

  await user.clear(screen.getByLabelText(/name/i));
  await user.type(screen.getByLabelText(/name/i), 'Renamed Cookie');
  await user.tab();

  expect(screen.getByLabelText(/slug/i)).toHaveValue('ube-crinkles');
});

it('maps the pesos price field to centavos and calls onSave then onClose', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(<ProductFormModal onSave={onSave} onClose={onClose} />);

  await user.type(screen.getByLabelText(/name/i), 'Choco Chip Cookies');
  await user.tab();
  await user.type(screen.getByLabelText(/price/i), '150.50');
  await user.click(screen.getByRole('button', { name: /add product/i }));

  await waitFor(() =>
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Choco Chip Cookies',
        slug: 'choco-chip-cookies',
        priceCentavos: 15050,
      }),
    ),
  );
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
});

it('shows a field-level slug error on a 409 duplicate-slug response and keeps the modal open', async () => {
  const user = userEvent.setup();
  const onSave = vi
    .fn()
    .mockRejectedValue(new ApiError(409, 'Conflict', 'Slug already in use'));
  const onClose = vi.fn();
  render(<ProductFormModal onSave={onSave} onClose={onClose} initialValues={editValues} />);

  await user.type(screen.getByLabelText(/price/i), '5');
  await user.click(screen.getByRole('button', { name: /save/i }));

  expect(await screen.findByText('Slug already in use')).toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
});

it('runs the inline delete confirmation and calls onDelete then onClose', async () => {
  const user = userEvent.setup();
  const onDelete = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(
    <ProductFormModal
      onSave={vi.fn()}
      onClose={onClose}
      onDelete={onDelete}
      initialValues={editValues}
    />,
  );

  await user.click(screen.getByRole('button', { name: /delete product/i }));

  expect(screen.queryByRole('button', { name: /delete product/i })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: /yes, delete/i }));

  await waitFor(() => expect(onDelete).toHaveBeenCalledWith(7));
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
});

it('cancels the inline delete confirmation without calling onDelete', async () => {
  const user = userEvent.setup();
  const onDelete = vi.fn();
  render(
    <ProductFormModal
      onSave={vi.fn()}
      onClose={vi.fn()}
      onDelete={onDelete}
      initialValues={editValues}
    />,
  );

  await user.click(screen.getByRole('button', { name: /delete product/i }));
  await user.click(screen.getByRole('button', { name: /cancel/i }));

  expect(screen.getByRole('button', { name: /delete product/i })).toBeInTheDocument();
  expect(onDelete).not.toHaveBeenCalled();
});

it('calls onClose when Escape is pressed', async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  render(<ProductFormModal onSave={vi.fn()} onClose={onClose} />);

  await user.keyboard('{Escape}');

  expect(onClose).toHaveBeenCalledOnce();
});

it('ignores Escape while a submission is in flight', async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onSave = vi.fn().mockReturnValue(new Promise(() => {}));
  render(<ProductFormModal onSave={onSave} onClose={onClose} />);

  await user.type(screen.getByLabelText(/name/i), 'Choco Chip Cookies');
  await user.tab();
  await user.type(screen.getByLabelText(/price/i), '150.50');
  await user.click(screen.getByRole('button', { name: /add product/i }));

  await waitFor(() => expect(onSave).toHaveBeenCalledOnce());

  await user.keyboard('{Escape}');

  expect(onClose).not.toHaveBeenCalled();
});

it('focuses the dialog heading on mount', () => {
  render(<ProductFormModal onSave={vi.fn()} onClose={vi.fn()} />);

  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Add product' }));
});

it('shows a save-first message instead of the photo manager in add mode', () => {
  render(<ProductFormModal onSave={vi.fn()} onClose={vi.fn()} />);

  expect(screen.getByText(/save the product first to add photos/i)).toBeInTheDocument();
  expect(screen.queryByLabelText(/add photo/i)).not.toBeInTheDocument();
});

it('shows a fallback message in edit mode when image handlers are not provided', () => {
  render(<ProductFormModal onSave={vi.fn()} onClose={vi.fn()} initialValues={editValues} />);

  expect(
    screen.getByText(/photo management isn.t available here/i),
  ).toBeInTheDocument();
});

it('embeds the photo manager in edit mode when image handlers are provided', () => {
  const images: AdminProductImage[] = [{ id: 5, url: '/images/ube.jpg', sortOrder: 0 }];
  render(
    <ProductFormModal
      onSave={vi.fn()}
      onClose={vi.fn()}
      initialValues={editValues}
      images={images}
      onUploadImage={vi.fn()}
      onDeleteImage={vi.fn()}
    />,
  );

  expect(screen.queryByText(/save the product first/i)).not.toBeInTheDocument();
  expect(screen.getByRole('img', { name: /product photo/i })).toHaveAttribute(
    'src',
    '/images/ube.jpg',
  );
  expect(screen.getByLabelText(/add photo/i)).toBeInTheDocument();
});

it('calls the wired onUploadImage from the embedded photo manager', async () => {
  const user = userEvent.setup();
  const onUploadImage = vi.fn().mockResolvedValue(undefined);
  render(
    <ProductFormModal
      onSave={vi.fn()}
      onClose={vi.fn()}
      initialValues={editValues}
      images={[]}
      onUploadImage={onUploadImage}
      onDeleteImage={vi.fn()}
    />,
  );

  const file = new File(['x'], 'photo.png', { type: 'image/png' });
  await user.upload(screen.getByLabelText(/add photo/i), file);

  await waitFor(() => expect(onUploadImage).toHaveBeenCalledWith(file));
});
