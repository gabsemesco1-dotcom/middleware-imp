import { z } from 'zod';

export const createUserSchema = z.object({
  username: z.string().min(3).max(50),
  password: z.string().min(6),
  phone: z.string().min(5).max(20)
});

export const updateUserSchema = createUserSchema.partial();