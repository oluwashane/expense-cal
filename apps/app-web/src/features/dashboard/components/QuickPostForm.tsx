import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRightLeft, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { AccountBalance } from '@/api/ledger.api';
import { useQuickPostMutation } from '@/queries/ledger.queries';
import { quickPostSchema, type QuickPostValues } from '../schemas/quick-post.schema';

interface QuickPostFormProps {
  accounts: AccountBalance[];
}

export function QuickPostForm({ accounts }: QuickPostFormProps) {
  const mutation = useQuickPostMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<QuickPostValues>({
    resolver: zodResolver(quickPostSchema),
    defaultValues: {
      description: '',
      debitAccountId: '',
      creditAccountId: '',
      amount: '',
    },
  });

  const onSubmit = async (values: QuickPostValues) => {
    await mutation.mutateAsync(values);
    reset();
  };

  return (
    <section className="bg-card border border-border rounded-sm p-5">
      <div className="flex items-center gap-2 mb-4">
        <ArrowRightLeft className="w-4 h-4 text-accent" />
        <h2 className="text-sm font-semibold text-foreground">Post Double-Entry Movement</h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <div>
          <label htmlFor="qp-desc" className="block text-xs font-medium text-foreground mb-1">
            Description<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <input
            id="qp-desc"
            type="text"
            placeholder="Client Gig Payout / ATM Withdrawal / Fuel"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
            {...register('description')}
          />
          {errors.description && (
            <p className="text-xs text-destructive mt-1">{errors.description.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="qp-debit" className="block text-xs font-medium text-foreground mb-1">
            Destination / Expense (DEBIT)
            <span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <select
            id="qp-debit"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
            {...register('debitAccountId')}
          >
            <option value="">Select account...</option>
            {accounts.map((acc) => (
              <option key={acc.accountId} value={acc.accountId}>
                {acc.name} ({acc.currency})
              </option>
            ))}
          </select>
          {errors.debitAccountId && (
            <p className="text-xs text-destructive mt-1">{errors.debitAccountId.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="qp-credit" className="block text-xs font-medium text-foreground mb-1">
            Source / Income (CREDIT)
            <span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <select
            id="qp-credit"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
            {...register('creditAccountId')}
          >
            <option value="">Select account...</option>
            {accounts.map((acc) => (
              <option key={acc.accountId} value={acc.accountId}>
                {acc.name} ({acc.currency})
              </option>
            ))}
          </select>
          {errors.creditAccountId && (
            <p className="text-xs text-destructive mt-1">{errors.creditAccountId.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="qp-amount" className="block text-xs font-medium text-foreground mb-1">
            Amount<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <input
            id="qp-amount"
            type="text"
            inputMode="decimal"
            placeholder="50000.00"
            className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
            {...register('amount')}
          />
          {errors.amount && (
            <p className="text-xs text-destructive mt-1">{errors.amount.message}</p>
          )}
        </div>

        {mutation.error && (
          <p className="text-xs text-destructive">{mutation.error.message}</p>
        )}

        <button
          type="submit"
          disabled={isSubmitting || mutation.isPending}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-sm font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50 hover:opacity-95"
        >
          <Plus className="w-4 h-4" />
          {isSubmitting || mutation.isPending ? 'Posting...' : 'Post Balanced Entry'}
        </button>
      </form>
    </section>
  );
}
