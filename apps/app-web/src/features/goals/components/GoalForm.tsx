import { AccountType, GoalPriority } from '@expense-cal/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { AccountBalance } from '@/api/ledger.api';
import { useCreateGoalMutation } from '@/queries/goals.queries';
import { createGoalSchema, type CreateGoalValues } from '../schemas/goal.schema';

interface GoalFormProps {
  accounts: AccountBalance[];
}

export function GoalForm({ accounts }: GoalFormProps) {
  const mutation = useCreateGoalMutation();
  const goalAccounts = accounts.filter(
    (a) => a.type === AccountType.GOAL_SINKING_FUND || a.type === AccountType.INVESTMENT,
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateGoalValues>({
    resolver: zodResolver(createGoalSchema),
    defaultValues: {
      name: '',
      accountId: '',
      targetAmount: '',
      targetDate: '',
      priority: GoalPriority.HIGH,
    },
  });

  const onSubmit = async (values: CreateGoalValues) => {
    await mutation.mutateAsync({
      name: values.name,
      accountId: values.accountId,
      targetAmount: values.targetAmount,
      targetDate: values.targetDate ? new Date(values.targetDate).toISOString() : undefined,
      priority: values.priority,
    });
    reset();
  };

  return (
    <section className="bg-card border border-border rounded-sm p-5">
      <h2 className="text-sm font-semibold text-foreground mb-4">Create Financial Goal</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <div>
          <label htmlFor="gl-name" className="block text-xs font-medium text-foreground mb-1">
            Goal Name<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <input
            id="gl-name"
            type="text"
            placeholder="Buy Car / Annual Rent Reserve / ETF Target"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm"
            {...register('name')}
          />
          {errors.name && <p className="text-xs text-destructive mt-1">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="gl-acc" className="block text-xs font-medium text-foreground mb-1">
            Linked Fund Account<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <select
            id="gl-acc"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm"
            {...register('accountId')}
          >
            <option value="">Select sinking fund or investment account...</option>
            {goalAccounts.map((acc) => (
              <option key={acc.accountId} value={acc.accountId}>
                {acc.name} ({acc.currency})
              </option>
            ))}
          </select>
          {errors.accountId && (
            <p className="text-xs text-destructive mt-1">{errors.accountId.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="gl-target" className="block text-xs font-medium text-foreground mb-1">
            Target Amount<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <input
            id="gl-target"
            type="text"
            inputMode="decimal"
            placeholder="12000000.00"
            className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-background text-foreground border border-input rounded-sm"
            {...register('targetAmount')}
          />
          {errors.targetAmount && (
            <p className="text-xs text-destructive mt-1">{errors.targetAmount.message}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="gl-date" className="block text-xs font-medium text-foreground mb-1">
              Target Date
            </label>
            <input
              id="gl-date"
              type="date"
              className="w-full px-3 py-2 text-xs bg-background text-foreground border border-input rounded-sm"
              {...register('targetDate')}
            />
          </div>
          <div>
            <label htmlFor="gl-prio" className="block text-xs font-medium text-foreground mb-1">
              Priority
            </label>
            <select
              id="gl-prio"
              className="w-full px-3 py-2 text-xs bg-background text-foreground border border-input rounded-sm"
              {...register('priority')}
            >
              <option value={GoalPriority.CRITICAL}>Critical (e.g. Rent)</option>
              <option value={GoalPriority.HIGH}>High (e.g. Car)</option>
              <option value={GoalPriority.MEDIUM}>Medium</option>
              <option value={GoalPriority.LOW}>Low</option>
            </select>
          </div>
        </div>

        {mutation.error && <p className="text-xs text-destructive">{mutation.error.message}</p>}

        <button
          type="submit"
          disabled={isSubmitting || mutation.isPending}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-sm font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          {isSubmitting || mutation.isPending ? 'Creating...' : 'Create Goal Target'}
        </button>
      </form>
    </section>
  );
}
