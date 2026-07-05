import type { ChangeEvent, ReactElement } from 'react';
import { useId, useState } from 'react';
import type { AdminProductImage } from '../../api/admin-types';
import { ApiError } from '../../api/client';

export interface ProductImageManagerProps {
  productId: number;
  images: AdminProductImage[];
  onUpload: (file: File) => Promise<void>;
  onDelete: (imageId: number) => Promise<void>;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ACCEPT_ATTRIBUTE = ACCEPTED_TYPES.join(',');
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const TYPE_ERROR_MESSAGE = 'Only JPEG, PNG, or WEBP images are allowed.';
const SIZE_ERROR_MESSAGE = 'Image must be 5MB or smaller.';

const DELETE_BUTTON_CLASS =
  'absolute right-1 top-1 flex min-h-11 min-w-11 items-center justify-center rounded-full bg-ink/70 text-cream active:bg-ink/90';
const CONFIRM_BUTTON_CLASS =
  'min-h-11 min-w-11 rounded-full text-xs font-medium disabled:opacity-50';

export function ProductImageManager({
  productId,
  images,
  onUpload,
  onDelete,
}: ProductImageManagerProps): ReactElement {
  const inputId = useId();
  const [localError, setLocalError] = useState<string | undefined>();
  const [isUploading, setIsUploading] = useState(false);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setLocalError(undefined);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setLocalError(TYPE_ERROR_MESSAGE);
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setLocalError(SIZE_ERROR_MESSAGE);
      return;
    }

    setIsUploading(true);
    try {
      await onUpload(file);
    } catch (err) {
      setLocalError(err instanceof ApiError ? (err.detail ?? err.title) : GENERIC_ERROR_MESSAGE);
    } finally {
      setIsUploading(false);
    }
  }

  async function handleConfirmDelete(imageId: number): Promise<void> {
    setLocalError(undefined);
    setDeletingId(imageId);
    try {
      await onDelete(imageId);
      setConfirmingId(null);
    } catch (err) {
      setLocalError(err instanceof ApiError ? (err.detail ?? err.title) : GENERIC_ERROR_MESSAGE);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-3" aria-label={`Photos for product ${productId}`}>
      {localError ? (
        <p role="alert" className="text-sm text-red-700">
          {localError}
        </p>
      ) : null}

      <div className="grid grid-cols-3 gap-3">
        {images.map((image, index) => (
          <div
            key={image.id}
            className="relative aspect-square overflow-hidden rounded-xl bg-surface"
          >
            <img
              src={image.url}
              alt={`Product photo ${index + 1}`}
              className="h-full w-full object-cover"
            />

            {confirmingId === image.id ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-ink/70 p-1">
                <span className="text-xs font-medium text-cream">Delete?</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    className={`${CONFIRM_BUTTON_CLASS} bg-cream text-ink active:bg-cream/80`}
                    disabled={deletingId === image.id}
                    onClick={() => setConfirmingId(null)}
                  >
                    No
                  </button>
                  <button
                    type="button"
                    className={`${CONFIRM_BUTTON_CLASS} bg-red-700 text-cream active:bg-red-800`}
                    aria-busy={deletingId === image.id}
                    disabled={deletingId === image.id}
                    onClick={() => handleConfirmDelete(image.id)}
                  >
                    Yes
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                aria-label="Delete photo"
                className={DELETE_BUTTON_CLASS}
                onClick={() => setConfirmingId(image.id)}
              >
                ✕
              </button>
            )}
          </div>
        ))}

        <label
          htmlFor={inputId}
          aria-busy={isUploading}
          className="flex aspect-square min-h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-taupe/40 text-center text-sm text-taupe active:bg-taupe/10"
        >
          {isUploading ? 'Uploading…' : 'Add photo'}
          <input
            id={inputId}
            type="file"
            accept={ACCEPT_ATTRIBUTE}
            className="sr-only"
            disabled={isUploading}
            onChange={handleFileChange}
          />
        </label>
      </div>
    </div>
  );
}
