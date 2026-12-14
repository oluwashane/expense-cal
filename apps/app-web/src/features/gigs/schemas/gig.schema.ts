import { z } from 'zod';

export const createGigSchema = z.object({
  clientName: z.string().trim().min(2, 'Client name is required').max(160),
  projectName: z.string().trim().min(2, 'Project name is required').max(200),
  expectedAmount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid positive amount')
    .refine((v) => Number(v) > 0, 'Amount must be greater than zero'),
  currency: z.enum(['NGN', 'USD', 'EUR', 'GBP']),
  rentSplitPct: z.coerce.number().min(0).max(50),
  investSplitPct: z.coerce.number().min(0).max(50),
  carSplitPct: z.coerce.number().min(0).max(50),
});

export type CreateGigValues = z.infer<typeof createGigSchema>;
