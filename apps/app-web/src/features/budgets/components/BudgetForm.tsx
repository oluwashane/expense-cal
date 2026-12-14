import { LifeBucket } from '@expense-cal/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useCreateBudgetMutation } from '@/queries/budgets.queries';
import { createBudgetSchema, type CreateBudgetValues } from '../schemas/budget.schema';

interface BudgetFormProps {
  defaultCurrency: string;
}

export function BudgetForm({ defaultCurrency }: BudgetFormProps) {
  const mutation = useCreateBudgetMutation();
  const safeCurrency = (['NGN', 'USD', 'EUR', 'GBP'].includes(defaultCurrency)
    ? defaultCurrency
    : 'NGN') as CreateBudgetValues['currency'];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateBudgetValues>({
    resolver: zodResolver(createBudgetSchema),
    defaultValues: {
      name: '',
      lifeBucket: LifeBucket.NEEDS,
      limitAmount: '',
      currency: safeCurrency,
      rolloverEnabled: false,
    },
  });

  const onSubmit = async (values: CreateBudgetValues) => {
    await mutation.mutateAsync(values);
    reset();
  };

  return (
    <section className="bg-card border border-border rounded-sm p-5">
      <h2 className="text-sm font-semibold text-foreground mb-4">Create Monthly Budget</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <div>
          <label htmlFor="b-name" className="block text-xs font-medium text-foreground mb-1">
            Budget Name<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <input
            id="b-name"
            type="text"
            placeholder="Food & Groceries / Lifestyle Wants"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
            {...register('name')}
          />
          {errors.name && <p className="text-xs text-destructive mt-1">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="b-bucket" className="block text-xs font-medium text-foreground mb-1">
            Life Bucket<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <select
            id="b-bucket"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm"
            {...register('lifeBucket')}
          >
            <option value={LifeBucket.FIXED_OBLIGATION}>Fixed Obligations &amp; Rent</option>
            <option value={LifeBucket.NEEDS}>Essential Needs</option>
            <option value={LifeBucket.WANTS}>Lifestyle &amp; Wants</option>
            <option value={LifeBucket.LEAKAGE_IMPULSE}>Leakage &amp; Impulse Cap</option>
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label htmlFor="b-limit" className="block text-xs font-medium text-foreground mb-1">
              Monthly Limit<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
            </label>
            <input
              id="b-limit"
              type="text"
              inputMode="decimal"
              placeholder="150000.00"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-background text-foreground border border-input rounded-sm"
              {...register('limitAmount')}
            />
            {errors.limitAmount && (
              <p className="text-xs text-destructive mt-1">{errors.limitAmount.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="b-curr" className="block text-xs font-medium text-foreground mb-1">
              Currency
            </label>
            <select
              id="b-curr"
              className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm"
              {...register('currency')}
            >
              <option value="NGN">NGN</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
          <input type="checkbox" className="rounded-sm" {...register('rolloverEnabled')} />
          Enable unused balance rollover next month
        </label>

        {mutation.error && <p className="text-xs text-destructive">{mutation.error.message}</p>}

        <button
          type="submit"
          disabled={isSubmitting || mutation.isPending}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-sm font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          {isSubmitting || mutation.isPending ? 'Saving...' : 'Add Budget Envelope'}
        </button>
      </form>
    </section>
  );
}
