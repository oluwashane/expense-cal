import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useLoginMutation } from '@/queries/auth.queries';
import { setAuthTokens } from '@/utils/request';
import { signInSchema, type SignInValues } from '../schemas/auth.schema';

export function SignInForm() {
  const navigate = useNavigate();
  const loginMutation = useLoginMutation();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: SignInValues) => {
    const res = await loginMutation.mutateAsync(values);
    setAuthTokens(res.accessToken, res.refreshToken);
    await navigate({ to: '/dashboard' });
  };

  return (
    <div className="min-h-screen bg-secondary flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-card border border-border rounded-sm p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Sign in</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Access your double-entry ledger and leakage intelligence workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="sign-in-email" className="block text-xs font-medium text-foreground mb-1">
              Email<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
            </label>
            <input
              id="sign-in-email"
              type="email"
              autoComplete="email"
              placeholder="you@domain.com"
              className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
              {...register('email')}
            />
            {errors.email && (
              <p className="text-xs text-destructive mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="sign-in-password" className="block text-xs font-medium text-foreground mb-1">
              Password<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
            </label>
            <input
              id="sign-in-password"
              type="password"
              autoComplete="current-password"
              placeholder="Minimum 8 characters"
              className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
              {...register('password')}
            />
            {errors.password && (
              <p className="text-xs text-destructive mt-1">{errors.password.message}</p>
            )}
          </div>

          {loginMutation.error && (
            <div className="p-3 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-sm">
              {loginMutation.error.message}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || loginMutation.isPending}
            className="w-full py-2.5 text-sm font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50 transition hover:opacity-95"
          >
            {isSubmitting || loginMutation.isPending ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-xs text-muted-foreground mt-6 text-center">
          New to ExpenseCal?{' '}
          <Link to="/register" className="text-accent font-medium hover:underline">
            Create ledger account
          </Link>
        </p>
      </div>
    </div>
  );
}
