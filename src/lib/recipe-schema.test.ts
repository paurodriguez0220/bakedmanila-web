import { describe, expect, it } from 'vitest';
import { recipeSchema } from './recipe-schema';

const VALID = {
  name: 'Chocolate Chip',
  yieldPerBatch: 8,
  ingredients: [{ name: 'Flour', quantity: 250, unit: 'g' }],
};

describe('recipeSchema', () => {
  it('accepts a valid recipe', () => {
    expect(recipeSchema.safeParse(VALID).success).toBe(true);
  });

  it('accepts a countable ingredient without a unit', () => {
    const result = recipeSchema.safeParse({
      ...VALID,
      ingredients: [{ name: 'Eggs', quantity: 3 }],
    });
    expect(result.success).toBe(true);
  });

  it('rejects an empty ingredient list', () => {
    expect(recipeSchema.safeParse({ ...VALID, ingredients: [] }).success).toBe(false);
  });

  it('rejects a zero yield', () => {
    expect(recipeSchema.safeParse({ ...VALID, yieldPerBatch: 0 }).success).toBe(false);
  });

  it('rejects a non-integer yield', () => {
    expect(recipeSchema.safeParse({ ...VALID, yieldPerBatch: 2.5 }).success).toBe(false);
  });

  it('rejects a zero ingredient quantity', () => {
    const result = recipeSchema.safeParse({
      ...VALID,
      ingredients: [{ name: 'Flour', quantity: 0 }],
    });
    expect(result.success).toBe(false);
  });
});
