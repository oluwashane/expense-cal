import { z } from 'zod';

export const quickPostSchema = z
  .object({
    description: z.string().trim().min(2, 'Description must be at least 2 characters').max(280),
    debitAccountId: z.string().uuid('Select a destination/expense account'),
    creditAccountId: z.string().uuid('Select a source/income account'),
    amount: z
      .string()
      .trim()
      .regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid positive amount (e.g. 50000.00)')
      .refine((v) => Number(v) > 0, 'Amount must be greater than zero'),
  })
  .refine((data) => data.debitAccountId !== data.creditAccountId, {
    message: 'Destination and source accounts must be different',
    path: ['creditAccountId'],
  });

export type QuickPostValues = z.infer<typeof quickPostSchema>;
