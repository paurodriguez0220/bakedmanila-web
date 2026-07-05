import { z } from 'zod';

export function todayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(1, 'Your name is required').max(100),
  phone: z.string().regex(/^(\+63|0)9\d{9}$/, 'PH mobile number, e.g. 09171234567'),
  email: z.string().email('Invalid email').max(256).optional().or(z.literal('')),
  messengerHandle: z.string().max(100).optional(),
  preferredDate: z.string().refine((d) => d >= todayIsoDate(), 'Pick today or a future date'),
  isRush: z.boolean(),
  notes: z.string().max(1000).optional(),
  fulfillmentType: z.enum(['Pickup', 'Delivery']),
  paymentMethod: z.enum(['ManualGcash', 'ManualBankTransfer', 'Cod']),
});

export type CheckoutForm = z.infer<typeof checkoutSchema>;
