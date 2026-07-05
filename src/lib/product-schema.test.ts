import { describe, expect, it } from 'vitest';
import { productSchema, slugify } from './product-schema';

function validSample() {
  return {
    name: 'Ube Crinkles',
    slug: 'ube-crinkles',
    description: 'Soft ube cookies rolled in powdered sugar.',
    priceCentavos: 28000,
    isAvailable: true,
    sortOrder: 0,
  };
}

describe('slugify', () => {
  it('lowercases and hyphenates a simple name', () => {
    expect(slugify('Ube Crinkles!')).toBe('ube-crinkles');
  });

  it('collapses runs of non-alphanumeric characters into a single hyphen', () => {
    expect(slugify('Choco   Chip -- Cookies!!')).toBe('choco-chip-cookies');
  });

  it('trims leading and trailing hyphens', () => {
    expect(slugify('  -Brownie Bites-  ')).toBe('brownie-bites');
  });

  it('preserves digits', () => {
    expect(slugify('Box of 12 Cookies')).toBe('box-of-12-cookies');
  });
});

describe('productSchema', () => {
  it('accepts a valid sample', () => {
    const result = productSchema.safeParse(validSample());

    expect(result.success).toBe(true);
  });

  it('accepts a sample without a description', () => {
    const { description, ...rest } = validSample();
    void description;
    const result = productSchema.safeParse(rest);

    expect(result.success).toBe(true);
  });

  it('rejects an empty name', () => {
    const result = productSchema.safeParse({ ...validSample(), name: '' });

    expect(result.success).toBe(false);
  });

  it('rejects a slug with uppercase letters', () => {
    const result = productSchema.safeParse({ ...validSample(), slug: 'Ube-Crinkles' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toMatch(/lowercase letters/i);
    }
  });

  it('rejects a slug with spaces', () => {
    const result = productSchema.safeParse({ ...validSample(), slug: 'ube crinkles' });

    expect(result.success).toBe(false);
  });

  it('rejects a slug with double hyphens', () => {
    const result = productSchema.safeParse({ ...validSample(), slug: 'ube--crinkles' });

    expect(result.success).toBe(false);
  });

  it('rejects a slug with a leading hyphen', () => {
    const result = productSchema.safeParse({ ...validSample(), slug: '-ube-crinkles' });

    expect(result.success).toBe(false);
  });

  it('rejects a priceCentavos of zero', () => {
    const result = productSchema.safeParse({ ...validSample(), priceCentavos: 0 });

    expect(result.success).toBe(false);
  });

  it('rejects a priceCentavos above the max', () => {
    const result = productSchema.safeParse({ ...validSample(), priceCentavos: 100_000_001 });

    expect(result.success).toBe(false);
  });

  it('rejects a negative sortOrder', () => {
    const result = productSchema.safeParse({ ...validSample(), sortOrder: -1 });

    expect(result.success).toBe(false);
  });

  it('rejects a non-integer sortOrder', () => {
    const result = productSchema.safeParse({ ...validSample(), sortOrder: 1.5 });

    expect(result.success).toBe(false);
  });
});
