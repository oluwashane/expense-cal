import { createFileRoute } from '@tanstack/react-router';
import { GoalsContainer } from '@/features/goals';

export const Route = createFileRoute('/_dashboard/goals')({
  component: GoalsContainer,
});
