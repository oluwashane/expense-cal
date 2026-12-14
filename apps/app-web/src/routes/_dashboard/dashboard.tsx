import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { z } from 'zod';
import { AiWorkspaceContainer } from '@/features/workspace';

const dashboardSearchSchema = z.object({
  c: z.string().uuid().optional().catch(undefined),
});

const defaultSearch = { c: undefined };

export const Route = createFileRoute('/_dashboard/dashboard')({
  validateSearch: dashboardSearchSchema,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  component: DashboardRoute,
});

function DashboardRoute() {
  const { c } = Route.useSearch();
  return <AiWorkspaceContainer conversationId={c} />;
}
