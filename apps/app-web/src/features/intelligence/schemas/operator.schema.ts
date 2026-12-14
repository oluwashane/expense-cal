import { z } from 'zod';

export const operatorCommandSchema = z.object({
  prompt: z.string().trim().min(2, 'Enter a command or financial question').max(2000),
  executionMode: z.enum(['CONFIRM', 'AUTONOMOUS']),
});

export type OperatorCommandValues = z.infer<typeof operatorCommandSchema>;
