import { AccountType, formatMinorUnits, LifeBucket } from '@expense-cal/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { Wallet } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { AccountBalance } from '@/api/ledger.api';
import { useReconcileCashMutation } from '@/queries/ledger.queries';

const reconcileSchema = z.object({
  countedCashAmount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter counted cash amount (e.g. 12000.00)'),
});

type ReconcileValues = z.infer<typeof reconcileSchema>;

interface CashReconcileCardProps {
  accounts: AccountBalance[];
}

export function CashReconcileCard({ accounts }: CashReconcileCardProps) {
  const mutation = useReconcileCashMutation();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const cashAccount = accounts.find((a) => a.type === AccountType.CASH_WALLET);
  const leakageAccount =
    accounts.find((a) => a.lifeBucket === LifeBucket.LEAKAGE_IMPULSE) ??
    accounts.find((a) => a.type === AccountType.EXPENSE_CATEGORY);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReconcileValues>({
    resolver: zodResolver(reconcileSchema),
    defaultValues: { countedCashAmount: '' },
  });

  if (!cashAccount || !leakageAccount) {
    return null;
  }

  const onSubmit = async (values: ReconcileValues) => {
    setStatusMessage(null);
    const res = await mutation.mutateAsync({
      cashAccountId: cashAccount.accountId,
      leakageExpenseAccountId: leakageAccount.accountId,
      countedCashAmount: values.countedCashAmount,
    });
    setStatusMessage(res.message);
    reset();
  };

  return (
    <section className="bg-card border border-border rounded-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-semibold text-foreground">Cash Wallet Reconciliation</h2>
        </div>
        <span className="text-xs font-mono tabular-nums text-muted-foreground">
          Ledger: {formatMinorUnits(cashAccount.nativeBalanceMinor, cashAccount.currency)}
        </span>
      </div>

      <p className="text-xs text-muted-foreground mb-3">
        Enter the physical cash left in your pocket. Any missing difference is automatically logged
        as Untracked Cash Leakage.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col sm:flex-row gap-2" noValidate>
        <div className="flex-1">
          <input
            type="text"
            inputMode="decimal"
            placeholder="Physical cash on hand (e.g. 12000.00)"
            className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-background text-foreground border border-input rounded-sm"
            {...register('countedCashAmount')}
          />
          {errors.countedCashAmount && (
            <p className="text-xs text-destructive mt-1">{errors.countedCashAmount.message}</p>
          )}
        </div>
        <button
          type="submit"
          disabled={isSubmitting || mutation.isPending}
          className="px-4 py-2 text-xs font-medium bg-primary text-primary-foreground rounded-sm disabled:opacity-50 shrink-0"
        >
          {isSubmitting || mutation.isPending ? 'Reconciling...' : 'Reconcile Cash'}
        </button>
      </form>

      {statusMessage && (
        <p className="text-xs text-success mt-2">{statusMessage}</p>
      )}
      {mutation.error && (
        <p className="text-xs text-destructive mt-2">{mutation.error.message}</p>
      )}
    </section>
  );
}
