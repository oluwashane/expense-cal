import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { SignInForm } from '@/features/auth';
import { redirectIfAuthenticated } from '@/utils/route-guards';

const signInSearchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
});

export const Route = createFileRoute('/sign-in')({
  validateSearch: (search) => signInSearchSchema.parse(search),
  beforeLoad: () => redirectIfAuthenticated(),
  component: SignInForm,
});
