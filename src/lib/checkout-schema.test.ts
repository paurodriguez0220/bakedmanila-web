import { describe, expect, it } from 'vitest';
import { checkoutSchema, todayIsoDate } from './checkout-schema';

function validSample() {
  return {
    customerName: 'Juana Dela Cruz',
    phone: '09171234567',
    email: '',
    messengerHandle: '',
    preferredDate: todayIsoDate(),
    isRush: false,
    notes: '',
    fulfillmentType: 'Pickup' as const,
    paymentMethod: 'ManualGcash' as const,
  };
}

describe('todayIsoDate', () => {
  it('returns the local date as yyyy-MM-dd', () => {
    const now = new Date();
    const expected = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');

    expect(todayIsoDate()).toBe(expected);
  });
});

describe('checkoutSchema', () => {
  it('accepts a valid sample', () => {
    const result = checkoutSchema.safeParse(validSample());

    expect(result.success).toBe(true);
  });

  it('rejects a malformed PH mobile number', () => {
    const result = checkoutSchema.safeParse({ ...validSample(), phone: '12345' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toMatch(/PH mobile number/i);
    }
  });

  it('rejects a preferred date in the past', () => {
    const result = checkoutSchema.safeParse({ ...validSample(), preferredDate: '2000-01-01' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toMatch(/today or a future date/i);
    }
  });

  it('rejects a missing customer name', () => {
    const result = checkoutSchema.safeParse({ ...validSample(), customerName: '' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toMatch(/name is required/i);
    }
  });
});
