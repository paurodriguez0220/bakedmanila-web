import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import type { AdminProductImage } from '../../api/admin-types';
import { ProductImageManager } from './product-image-manager';

const images: AdminProductImage[] = [
  { id: 1, url: '/images/one.jpg', sortOrder: 0 },
  { id: 2, url: '/images/two.jpg', sortOrder: 1 },
];

function makeFile(name: string, type: string, sizeBytes: number): File {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
}

it('renders a thumbnail for each image', () => {
  render(
    <ProductImageManager productId={1} images={images} onUpload={vi.fn()} onDelete={vi.fn()} />,
  );

  expect(screen.getAllByRole('img')).toHaveLength(2);
});

it('runs the inline delete confirmation and calls onDelete with the image id', async () => {
  const user = userEvent.setup();
  const onDelete = vi.fn().mockResolvedValue(undefined);
  render(
    <ProductImageManager productId={1} images={images} onUpload={vi.fn()} onDelete={onDelete} />,
  );

  await user.click(screen.getAllByRole('button', { name: /delete photo/i })[0]);

  expect(screen.getByText('Delete?')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /^yes$/i }));

  await waitFor(() => expect(onDelete).toHaveBeenCalledWith(1));
});

it('cancels the inline delete confirmation without calling onDelete', async () => {
  const user = userEvent.setup();
  const onDelete = vi.fn();
  render(
    <ProductImageManager productId={1} images={images} onUpload={vi.fn()} onDelete={onDelete} />,
  );

  await user.click(screen.getAllByRole('button', { name: /delete photo/i })[0]);
  await user.click(screen.getByRole('button', { name: /^no$/i }));

  expect(screen.queryByText('Delete?')).not.toBeInTheDocument();
  expect(onDelete).not.toHaveBeenCalled();
});

it('calls onUpload with the selected file', async () => {
  const user = userEvent.setup();
  const onUpload = vi.fn().mockResolvedValue(undefined);
  render(<ProductImageManager productId={1} images={[]} onUpload={onUpload} onDelete={vi.fn()} />);

  const file = makeFile('photo.png', 'image/png', 1024);
  await user.upload(screen.getByLabelText(/add photo/i), file);

  await waitFor(() => expect(onUpload).toHaveBeenCalledWith(file));
});

it('shows a local error and does not call onUpload for an oversize file', async () => {
  const user = userEvent.setup();
  const onUpload = vi.fn();
  render(<ProductImageManager productId={1} images={[]} onUpload={onUpload} onDelete={vi.fn()} />);

  const file = makeFile('big.png', 'image/png', 6 * 1024 * 1024);
  await user.upload(screen.getByLabelText(/add photo/i), file);

  expect(await screen.findByRole('alert')).toHaveTextContent(/5mb/i);
  expect(onUpload).not.toHaveBeenCalled();
});

it('shows a local error and does not call onUpload for an unsupported file type', async () => {
  // applyAccept: false bypasses user-event's own accept-attribute filtering so the
  // file reaches our onChange handler, exercising our client-side type check directly.
  const user = userEvent.setup({ applyAccept: false });
  const onUpload = vi.fn();
  render(<ProductImageManager productId={1} images={[]} onUpload={onUpload} onDelete={vi.fn()} />);

  const file = makeFile('doc.pdf', 'application/pdf', 1024);
  await user.upload(screen.getByLabelText(/add photo/i), file);

  expect(await screen.findByRole('alert')).toHaveTextContent(/jpeg|png|webp/i);
  expect(onUpload).not.toHaveBeenCalled();
});

it('surfaces a server error message when onUpload rejects', async () => {
  const user = userEvent.setup();
  const onUpload = vi.fn().mockRejectedValue(new Error('boom'));
  render(<ProductImageManager productId={1} images={[]} onUpload={onUpload} onDelete={vi.fn()} />);

  const file = makeFile('photo.png', 'image/png', 1024);
  await user.upload(screen.getByLabelText(/add photo/i), file);

  expect(await screen.findByRole('alert')).toBeInTheDocument();
});

it('shows aria-busy on the upload tile while an upload is in flight', async () => {
  const user = userEvent.setup();
  let resolveUpload: () => void = () => {};
  const onUpload = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        resolveUpload = resolve;
      }),
  );
  render(<ProductImageManager productId={1} images={[]} onUpload={onUpload} onDelete={vi.fn()} />);

  const input = screen.getByLabelText(/add photo/i);
  const file = makeFile('photo.png', 'image/png', 1024);
  const uploadPromise = user.upload(input, file);

  await waitFor(() => expect(input.closest('label')).toHaveAttribute('aria-busy', 'true'));

  resolveUpload();
  await uploadPromise;
});
