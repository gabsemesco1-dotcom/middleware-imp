import { z } from 'zod';

export const createBookSchema = z.object({
  isbn: z.string().min(1),
  title: z.string().min(1),
  stock: z.number().int().min(0).optional(),
  categoryId: z.number().int().positive().nullable().optional()
});

export const updateBookSchema = createBookSchema.partial();