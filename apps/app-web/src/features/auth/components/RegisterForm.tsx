import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useRegisterMutation } from '@/queries/auth.queries';
import { setAuthTokens } from '@/utils/request';
import { registerSchema, type RegisterValues } from '../schemas/auth.schema';

export function RegisterForm() {
  const navigate = useNavigate();
  const registerMutation = useRegisterMutation();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      baseCurrency: 'NGN',
    },
  });

  const onSubmit = async (values: RegisterValues) => {
    const res = await registerMutation.mutateAsync(values);
    setAuthTokens(res.accessToken, res.refreshToken);
    await navigate({ to: '/dashboard' });
  };

  return (
    <div className="min-h-screen bg-secondary flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-card border border-border rounded-sm p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Create Account
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Initialize your multi-currency double-entry chart of accounts.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-foreground mb-1">
              Full Name<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              placeholder="Udo Ogbulafor"
              className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
              {...register('fullName')}
            />
            {errors.fullName && (
              <p className="text-xs text-destructive mt-1">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-foreground mb-1">
              Email<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
            </label>
            <input
              id="reg-email"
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
            <label htmlFor="reg-password" className="block text-xs font-medium text-foreground mb-1">
              Password<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
              {...register('password')}
            />
            {errors.password && (
              <p className="text-xs text-destructive mt-1">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-currency" className="block text-xs font-medium text-foreground mb-1">
              Primary Reporting Currency<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
            </label>
            <select
              id="reg-currency"
              className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
              {...register('baseCurrency')}
            >
              <option value="NGN">NGN — Nigerian Naira (₦)</option>
              <option value="USD">USD — US Dollar ($)</option>
              <option value="EUR">EUR — Euro (€)</option>
              <option value="GBP">GBP — British Pound (£)</option>
            </select>
          </div>

          {registerMutation.error && (
            <div className="p-3 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-sm">
              {registerMutation.error.message}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || registerMutation.isPending}
            className="w-full py-2.5 text-sm font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50 transition hover:opacity-95"
          >
            {isSubmitting || registerMutation.isPending ? 'Creating...' : 'Initialize Ledger Account'}
          </button>
        </form>

        <p className="text-xs text-muted-foreground mt-6 text-center">
          Already have an account?{' '}
          <Link to="/sign-in" className="text-accent font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
