import { z } from 'zod';

export const productSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'lowercase letters, digits, single hyphens'),
  description: z.string().max(2000).optional(),
  priceCentavos: z.number().int().min(1).max(100_000_000),
  isAvailable: z.boolean(),
  sortOrder: z.number().int().min(0),
});

export type ProductSchema = z.infer<typeof productSchema>;

export function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
