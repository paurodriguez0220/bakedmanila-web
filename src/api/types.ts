export interface ProductImageDto { url: string }
export interface ProductDto {
  slug: string; name: string; description: string;
  priceCentavos: number; isAvailable: boolean; images: ProductImageDto[];
}
export interface OrderItemDto { productName: string; unitPriceCentavos: number; quantity: number }
export interface OrderDto {
  orderNumber: string; status: string; preferredDate: string;
  fulfillmentType: string; subtotalCentavos: number; items: OrderItemDto[];
}
export type FulfillmentType = 'Pickup' | 'Delivery';
export type PaymentMethod = 'ManualGcash' | 'ManualBankTransfer' | 'Cod';
export interface PlaceOrderRequest {
  items: { productSlug: string; quantity: number }[];
  customerName: string; phone: string; email?: string; messengerHandle?: string;
  preferredDate: string; isRush: boolean; notes?: string;
  fulfillmentType: FulfillmentType; paymentMethod: PaymentMethod;
}
