import { IngestionChannel } from '@expense-cal/shared';
import { z } from 'zod';

export const captureTextSchema = z.object({
  text: z.string().trim().min(3, 'Enter a sentence or paste a bank alert').max(4000),
  channel: z.enum([IngestionChannel.NATURAL_LANGUAGE, IngestionChannel.BANK_ALERT]),
});

export type CaptureTextValues = z.infer<typeof captureTextSchema>;
