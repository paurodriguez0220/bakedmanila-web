import { act } from '@testing-library/react';
import { selectCount, selectSubtotalCentavos, useCartStore } from './cart';

beforeEach(() => act(() => useCartStore.getState().clear()));

const chip = { slug: 'classic-chip', name: 'Classic Chip', priceCentavos: 28000 };
const loaf = { slug: 'banana-bread', name: 'Banana Bread', priceCentavos: 35000 };

it('adds items and merges quantities by slug', () => {
  act(() => {
    useCartStore.getState().addItem(chip, 2);
    useCartStore.getState().addItem(chip, 1);
    useCartStore.getState().addItem(loaf, 1);
  });
  const { items } = useCartStore.getState();
  expect(items).toHaveLength(2);
  expect(items.find((i) => i.slug === 'classic-chip')?.quantity).toBe(3);
});

it('computes count and integer subtotal', () => {
  act(() => {
    useCartStore.getState().addItem(chip, 2);
    useCartStore.getState().addItem(loaf, 1);
  });
  expect(selectCount(useCartStore.getState())).toBe(3);
  expect(selectSubtotalCentavos(useCartStore.getState())).toBe(28000 * 2 + 35000);
});

it('setQuantity(0) removes the line', () => {
  act(() => {
    useCartStore.getState().addItem(chip, 2);
    useCartStore.getState().setQuantity('classic-chip', 0);
  });
  expect(useCartStore.getState().items).toHaveLength(0);
});

it('removeItem removes the line by slug', () => {
  act(() => {
    useCartStore.getState().addItem(chip, 2);
    useCartStore.getState().addItem(loaf, 1);
    useCartStore.getState().removeItem('classic-chip');
  });
  const { items } = useCartStore.getState();
  expect(items).toHaveLength(1);
  expect(items[0]?.slug).toBe('banana-bread');
});
