import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { z } from 'zod';
import { IntelligenceContainer } from '@/features/intelligence';

const intelligenceSearchSchema = z.object({
  days: z.coerce.number().int().pipe(z.union([z.literal(30), z.literal(60), z.literal(90)])).catch(30).default(30),
});

type IntelligenceSearch = z.infer<typeof intelligenceSearchSchema>;

const defaultSearch: IntelligenceSearch = { days: 30 };

export const Route = createFileRoute('/_dashboard/intelligence')({
  validateSearch: intelligenceSearchSchema,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  component: IntelligenceRoute,
});

function IntelligenceRoute() {
  const { days } = Route.useSearch();
  return <IntelligenceContainer days={days} />;
}
