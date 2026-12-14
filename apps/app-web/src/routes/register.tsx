import { createFileRoute } from '@tanstack/react-router';
import { RegisterForm } from '@/features/auth';
import { redirectIfAuthenticated } from '@/utils/route-guards';

export const Route = createFileRoute('/register')({
  beforeLoad: () => redirectIfAuthenticated(),
  component: RegisterForm,
});
