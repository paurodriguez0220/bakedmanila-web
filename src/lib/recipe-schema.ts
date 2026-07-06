import { z } from 'zod';

export const recipeIngredientSchema = z.object({
  name: z.string().trim().min(1, 'Ingredient name is required').max(100),
  quantity: z
    .number({ message: 'Enter a quantity' })
    .positive('Quantity must be greater than 0')
    .max(9_999_999.99),
  unit: z.string().trim().max(20).optional(),
});

export const recipeSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  yieldPerBatch: z
    .number({ message: 'Enter the pieces per batch' })
    .int('Whole pieces only')
    .min(1, 'At least 1 piece per batch')
    .max(10_000),
  notes: z.string().max(8000).optional(),
  productId: z.number().int().optional(),
  ingredients: z.array(recipeIngredientSchema).min(1, 'Add at least one ingredient'),
});

export type RecipeSchema = z.infer<typeof recipeSchema>;
