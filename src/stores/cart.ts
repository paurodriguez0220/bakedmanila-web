import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  slug: string;
  name: string;
  priceCentavos: number;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  addItem(item: Omit<CartItem, 'quantity'>, quantity: number): void;
  setQuantity(slug: string, quantity: number): void;
  removeItem(slug: string): void;
  clear(): void;
}

export const useCartStore: UseBoundStore<StoreApi<CartState>> = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item, quantity) =>
        set((state) => {
          const existing = state.items.find((i) => i.slug === item.slug);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.slug === item.slug ? { ...i, quantity: i.quantity + quantity } : i,
              ),
            };
          }
          return { items: [...state.items, { ...item, quantity }] };
        }),
      setQuantity: (slug, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.slug !== slug)
              : state.items.map((i) => (i.slug === slug ? { ...i, quantity } : i)),
        })),
      removeItem: (slug) => set((state) => ({ items: state.items.filter((i) => i.slug !== slug) })),
      clear: () => set({ items: [] }),
    }),
    { name: 'bakedmanila-cart', version: 1 },
  ),
);

export function selectCount(state: CartState): number {
  return state.items.reduce((total, item) => total + item.quantity, 0);
}

export function selectSubtotalCentavos(state: CartState): number {
  return state.items.reduce((total, item) => total + item.priceCentavos * item.quantity, 0);
}
