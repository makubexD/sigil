import { z } from 'zod';

export const Invoice = z.object({
  id: z.string(),
  total: z.number().nonnegative(),
});

export type Invoice = z.infer<typeof Invoice>;
