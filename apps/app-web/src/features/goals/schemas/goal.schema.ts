import { GoalPriority } from '@expense-cal/shared';
import { z } from 'zod';

export const createGoalSchema = z.object({
  name: z.string().trim().min(2, 'Goal name is required').max(140),
  accountId: z.string().uuid('Select a sinking fund or investment account'),
  targetAmount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid positive target amount')
    .refine((v) => Number(v) > 0, 'Target must be greater than zero'),
  targetDate: z.string().optional(),
  priority: z.nativeEnum(GoalPriority),
});

export type CreateGoalValues = z.infer<typeof createGoalSchema>;
