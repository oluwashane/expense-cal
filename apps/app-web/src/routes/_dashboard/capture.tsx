import { createFileRoute } from '@tanstack/react-router';
import { CaptureContainer } from '@/features/capture';

export const Route = createFileRoute('/_dashboard/capture')({
  component: CaptureContainer,
});
