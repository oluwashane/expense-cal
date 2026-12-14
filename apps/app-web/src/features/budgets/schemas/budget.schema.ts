import { LifeBucket } from '@expense-cal/shared';
import { z } from 'zod';

export const createBudgetSchema = z.object({
  name: z.string().trim().min(2, 'Budget name is required').max(120),
  lifeBucket: z.nativeEnum(LifeBucket),
  limitAmount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid positive amount')
    .refine((v) => Number(v) > 0, 'Limit must be greater than zero'),
  currency: z.enum(['NGN', 'USD', 'EUR', 'GBP']),
  rolloverEnabled: z.boolean(),
});

export type CreateBudgetValues = z.infer<typeof createBudgetSchema>;
