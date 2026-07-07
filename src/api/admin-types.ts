import type { OrderItemDto } from './types';

export type OrderStatus = 'Pending' | 'Confirmed' | 'Ready' | 'Completed' | 'Cancelled';
export type PaymentStatus = 'Unpaid' | 'Paid';

export interface AdminOrderDto {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  customerName: string;
  phone: string;
  email?: string;
  messengerHandle?: string;
  preferredDate: string;
  isRush: boolean;
  notes?: string;
  fulfillmentType: string;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  subtotalCentavos: number;
  createdAt: string;
  items: OrderItemDto[];
}

export interface AdminProductImage {
  id: number;
  url: string;
  sortOrder: number;
}

export interface AdminProductDto {
  id: number;
  slug: string;
  name: string;
  description: string;
  priceCentavos: number;
  isAvailable: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  images: AdminProductImage[];
}

export interface SaveProductRequest {
  name: string;
  slug: string;
  description?: string;
  priceCentavos: number;
  isAvailable: boolean;
  sortOrder: number;
}

export interface RecipeIngredientDto {
  id: number;
  name: string;
  quantity: number;
  unit?: string;
  sortOrder: number;
}

export interface AdminRecipeListItem {
  id: number;
  name: string;
  yieldPerBatch: number;
  ingredientCount: number;
  productId?: number;
  productName?: string;
}

export interface AdminRecipeDto {
  id: number;
  name: string;
  yieldPerBatch: number;
  notes?: string;
  productId?: number;
  productName?: string;
  createdAt: string;
  updatedAt: string;
  ingredients: RecipeIngredientDto[];
}

export interface SaveRecipeIngredient {
  name: string;
  quantity: number;
  unit?: string;
}

export interface SaveRecipeRequest {
  name: string;
  yieldPerBatch: number;
  notes?: string;
  productId?: number;
  ingredients: SaveRecipeIngredient[];
}

export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Ready', 'Cancelled'],
  Ready: ['Completed', 'Cancelled'],
  Completed: [],
  Cancelled: [],
};
