import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { AccountBalance } from '@/api/ledger.api';
import { useCreateGigMutation } from '@/queries/gigs.queries';
import { createGigSchema, type CreateGigValues } from '../schemas/gig.schema';

interface GigFormProps {
  accounts: AccountBalance[];
  defaultCurrency: string;
}

export function GigForm({ accounts, defaultCurrency }: GigFormProps) {
  const mutation = useCreateGigMutation();
  const safeCurrency = (['NGN', 'USD', 'EUR', 'GBP'].includes(defaultCurrency)
    ? defaultCurrency
    : 'NGN') as CreateGigValues['currency'];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateGigValues>({
    resolver: zodResolver(createGigSchema),
    defaultValues: {
      clientName: '',
      projectName: '',
      expectedAmount: '',
      currency: safeCurrency,
      rentSplitPct: 25,
      investSplitPct: 20,
      carSplitPct: 20,
    },
  });

  const onSubmit = async (values: CreateGigValues) => {
    const rentAcc = accounts.find((a) => a.name.toLowerCase().includes('rent') && a.type === 'GOAL_SINKING_FUND');
    const investAcc = accounts.find((a) => a.type === 'INVESTMENT');
    const carAcc = accounts.find((a) => a.name.toLowerCase().includes('car') && a.type === 'GOAL_SINKING_FUND');

    const splitRules = [
      ...(rentAcc && values.rentSplitPct > 0
        ? [{ targetAccountId: rentAcc.accountId, label: 'Rent Reserve', percentage: values.rentSplitPct }]
        : []),
      ...(investAcc && values.investSplitPct > 0
        ? [{ targetAccountId: investAcc.accountId, label: 'Investments', percentage: values.investSplitPct }]
        : []),
      ...(carAcc && values.carSplitPct > 0
        ? [{ targetAccountId: carAcc.accountId, label: 'Car Fund', percentage: values.carSplitPct }]
        : []),
    ];

    await mutation.mutateAsync({
      clientName: values.clientName,
      projectName: values.projectName,
      expectedAmount: values.expectedAmount,
      currency: values.currency,
      splitRules,
    });
    reset();
  };

  return (
    <section className="bg-card border border-border rounded-sm p-5">
      <h2 className="text-sm font-semibold text-foreground mb-4">Record Gig / Freelance Inflow</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <div>
          <label htmlFor="g-client" className="block text-xs font-medium text-foreground mb-1">
            Client Name<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <input
            id="g-client"
            type="text"
            placeholder="Acme Fintech"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm"
            {...register('clientName')}
          />
          {errors.clientName && (
            <p className="text-xs text-destructive mt-1">{errors.clientName.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="g-project" className="block text-xs font-medium text-foreground mb-1">
            Project / Deliverable<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <input
            id="g-project"
            type="text"
            placeholder="Landing Page & API Integration"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm"
            {...register('projectName')}
          />
          {errors.projectName && (
            <p className="text-xs text-destructive mt-1">{errors.projectName.message}</p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label htmlFor="g-amount" className="block text-xs font-medium text-foreground mb-1">
              Expected Amount<span className="text-destructive ml-0.5" aria-hidden="true">*</span>
            </label>
            <input
              id="g-amount"
              type="text"
              inputMode="decimal"
              placeholder="500000.00"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-background text-foreground border border-input rounded-sm"
              {...register('expectedAmount')}
            />
            {errors.expectedAmount && (
              <p className="text-xs text-destructive mt-1">{errors.expectedAmount.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="g-curr" className="block text-xs font-medium text-foreground mb-1">
              Currency
            </label>
            <select
              id="g-curr"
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

        <div className="pt-2 border-t border-border">
          <p className="text-xs font-medium text-foreground mb-2">Auto-Split Rules on Payout (%)</p>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="g-rent" className="block text-xs text-muted-foreground mb-1">Rent %</label>
              <input id="g-rent" type="number" className="w-full px-2 py-1.5 text-xs font-mono border border-input rounded-sm" {...register('rentSplitPct')} />
            </div>
            <div>
              <label htmlFor="g-inv" className="block text-xs text-muted-foreground mb-1">Invest %</label>
              <input id="g-inv" type="number" className="w-full px-2 py-1.5 text-xs font-mono border border-input rounded-sm" {...register('investSplitPct')} />
            </div>
            <div>
              <label htmlFor="g-car" className="block text-xs text-muted-foreground mb-1">Car %</label>
              <input id="g-car" type="number" className="w-full px-2 py-1.5 text-xs font-mono border border-input rounded-sm" {...register('carSplitPct')} />
            </div>
          </div>
        </div>

        {mutation.error && <p className="text-xs text-destructive">{mutation.error.message}</p>}

        <button
          type="submit"
          disabled={isSubmitting || mutation.isPending}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-sm font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          {isSubmitting || mutation.isPending ? 'Recording...' : 'Add Gig to Pipeline'}
        </button>
      </form>
    </section>
  );
}
