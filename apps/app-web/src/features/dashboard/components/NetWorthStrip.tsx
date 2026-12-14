import { formatMinorUnits } from '@expense-cal/shared';
import type { NetWorthSummary } from '@/api/ledger.api';

interface NetWorthStripProps {
  data?: NetWorthSummary;
  baseCurrency: string;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function NetWorthStrip({
  data,
  baseCurrency,
  isLoading,
  isError,
  onRetry,
}: NetWorthStripProps) {
  if (isLoading) {
    return (
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((slot) => (
          <div key={slot} className="h-24 bg-muted border border-border rounded-sm animate-pulse" />
        ))}
      </section>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-sm flex items-center justify-between">
        <p className="text-sm text-destructive">Unable to load net worth summary.</p>
        <button
          type="button"
          onClick={onRetry}
          className="text-xs font-medium px-3 py-1.5 bg-card border border-border rounded-sm text-foreground hover:bg-secondary"
        >
          Retry
        </button>
      </div>
    );
  }

  const liquidMinor = (
    BigInt(data.breakdown.bankMinor) + BigInt(data.breakdown.cashWalletMinor)
  ).toString();

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="p-4 rounded-sm border border-primary bg-primary text-primary-foreground">
        <p className="text-xs font-medium opacity-80">Net Worth</p>
        <p className="text-xl font-semibold font-mono tabular-nums mt-1">
          {formatMinorUnits(data.netWorthMinor, baseCurrency)}
        </p>
      </div>

      <div className="p-4 rounded-sm border border-border bg-card text-card-foreground">
        <p className="text-xs font-medium text-muted-foreground">Bank &amp; Cash Wallet</p>
        <p className="text-xl font-semibold font-mono tabular-nums mt-1">
          {formatMinorUnits(liquidMinor, baseCurrency)}
        </p>
      </div>

      <div className="p-4 rounded-sm border border-border bg-card text-card-foreground">
        <p className="text-xs font-medium text-muted-foreground">Investments</p>
        <p className="text-xl font-semibold font-mono tabular-nums mt-1">
          {formatMinorUnits(data.breakdown.investmentsMinor, baseCurrency)}
        </p>
      </div>

      <div className="p-4 rounded-sm border border-border bg-card text-card-foreground">
        <p className="text-xs font-medium text-muted-foreground">Goal Sinking Funds</p>
        <p className="text-xl font-semibold font-mono tabular-nums mt-1">
          {formatMinorUnits(data.breakdown.goalFundsMinor, baseCurrency)}
        </p>
      </div>
    </section>
  );
}
