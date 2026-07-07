import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RecipeFormModal } from './recipe-form-modal';

const PRODUCTS = [
  { id: 3, name: 'Choc Chip Cookies' },
  { id: 4, name: 'Banana Bread' },
];

const EDIT_VALUES = {
  id: 7,
  name: 'Chocolate Chip',
  yieldPerBatch: 8,
  notes: '## Steps',
  productId: 3,
  ingredients: [
    { name: 'Flour', quantity: 250, unit: 'g' },
    { name: 'Eggs', quantity: 1 },
  ],
};

describe('RecipeFormModal', () => {
  it('renders add mode with one empty ingredient row', () => {
    render(<RecipeFormModal productOptions={PRODUCTS} onSave={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Add recipe' })).toBeInTheDocument();
    expect(screen.getAllByLabelText(/ingredient name/i)).toHaveLength(1);
  });

  it('submits the typed recipe with ingredient order preserved', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<RecipeFormModal productOptions={PRODUCTS} onSave={onSave} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Name'), 'Chocolate Chip');
    await user.type(screen.getByLabelText('Pieces per batch'), '8');
    await user.type(screen.getAllByLabelText(/ingredient name/i)[0], 'Flour');
    await user.type(screen.getAllByLabelText(/quantity/i)[0], '250');
    await user.type(screen.getAllByLabelText(/unit/i)[0], 'g');
    await user.click(screen.getByRole('button', { name: 'Add ingredient' }));
    await user.type(screen.getAllByLabelText(/ingredient name/i)[1], 'Eggs');
    await user.type(screen.getAllByLabelText(/quantity/i)[1], '1');
    await user.click(screen.getByRole('button', { name: 'Add recipe' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave).toHaveBeenCalledWith({
      name: 'Chocolate Chip',
      yieldPerBatch: 8,
      notes: undefined,
      productId: undefined,
      ingredients: [
        { name: 'Flour', quantity: 250, unit: 'g' },
        { name: 'Eggs', quantity: 1, unit: undefined },
      ],
    });
  });

  it('sends the selected product id', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<RecipeFormModal productOptions={PRODUCTS} onSave={onSave} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Name'), 'Chocolate Chip');
    await user.type(screen.getByLabelText('Pieces per batch'), '8');
    await user.selectOptions(screen.getByLabelText('Linked product'), '3');
    await user.type(screen.getAllByLabelText(/ingredient name/i)[0], 'Flour');
    await user.type(screen.getAllByLabelText(/quantity/i)[0], '250');
    await user.click(screen.getByRole('button', { name: 'Add recipe' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][0].productId).toBe(3);
  });

  it('prefills edit mode and removes an ingredient row', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <RecipeFormModal
        productOptions={PRODUCTS}
        initialValues={EDIT_VALUES}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Edit recipe' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Chocolate Chip');
    expect(screen.getAllByLabelText(/ingredient name/i)).toHaveLength(2);

    await user.click(screen.getAllByRole('button', { name: /remove ingredient/i })[1]);
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][0].ingredients).toEqual([
      { name: 'Flour', quantity: 250, unit: 'g' },
    ]);
  });

  it('shows a validation error instead of submitting when no ingredient is filled in', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<RecipeFormModal productOptions={PRODUCTS} onSave={onSave} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Name'), 'Chocolate Chip');
    await user.type(screen.getByLabelText('Pieces per batch'), '8');
    await user.click(screen.getByRole('button', { name: 'Add recipe' }));

    expect(await screen.findAllByRole('alert')).not.toHaveLength(0);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('deletes after confirmation in edit mode', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(
      <RecipeFormModal
        productOptions={PRODUCTS}
        initialValues={EDIT_VALUES}
        onSave={vi.fn()}
        onDelete={onDelete}
        onClose={onClose}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Delete recipe' }));
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }));

    await waitFor(() => expect(onDelete).toHaveBeenCalledWith(7));
    expect(onClose).toHaveBeenCalled();
  });
});
