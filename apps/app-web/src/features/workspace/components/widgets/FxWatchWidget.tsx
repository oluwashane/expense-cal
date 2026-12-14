import { formatMinorUnits } from '@expense-cal/shared';
import { ArrowRightLeft, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import {
  useAccountBalancesQuery,
  useFxRatesQuery,
  useNetWorthQuery,
  useRecordFxRateMutation,
} from '@/queries/ledger.queries';

interface FxWatchWidgetProps {
  onQuickPrompt?: (prompt: string) => void;
}

export function FxWatchWidget({ onQuickPrompt }: FxWatchWidgetProps) {
  const fxQuery = useFxRatesQuery();
  const balancesQuery = useAccountBalancesQuery();
  const netWorthQuery = useNetWorthQuery();
  const recordMutation = useRecordFxRateMutation();

  const baseCurrency = netWorthQuery.data?.baseCurrency ?? 'NGN';
  const [fromCurr, setFromCurr] = useState(baseCurrency === 'USD' ? 'EUR' : 'USD');
  const [rateInput, setRateInput] = useState('');

  if (fxQuery.isLoading) {
    return <div className="h-36 bg-muted rounded-sm animate-pulse" />;
  }

  // Deduplicate latest snapshot per pair
  const latestByPair = new Map<string, NonNullable<typeof fxQuery.data>[number]>();
  for (const snap of fxQuery.data ?? []) {
    const key = `${snap.fromCurrency}->${snap.toCurrency}`;
    if (!latestByPair.has(key)) {
      latestByPair.set(key, snap);
    }
  }
  const latestPairs = Array.from(latestByPair.values()).slice(0, 6);

  const foreignAccounts = (balancesQuery.data ?? []).filter(
    (b) => b.currency !== baseCurrency && BigInt(b.nativeBalanceMinor) !== 0n,
  );

  const handleQuickSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = rateInput.trim();
    if (!cleaned || Number.isNaN(Number(cleaned)) || Number(cleaned) <= 0) return;
    recordMutation.mutate(
      {
        fromCurrency: fromCurr,
        toCurrency: baseCurrency,
        rate: cleaned,
        source: 'MANUAL',
      },
      { onSuccess: () => setRateInput('') },
    );
  };

  return (
    <div className="space-y-3">
      {foreignAccounts.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
            Foreign-Currency Holdings
          </span>
          <div className="divide-y divide-border border border-border rounded-sm bg-card">
            {foreignAccounts.map((acc) => (
              <div key={acc.accountId} className="px-2.5 py-2 flex items-center justify-between text-xs gap-2">
                <span className="font-medium text-foreground truncate">{acc.name}</span>
                <div className="text-right shrink-0">
                  <span className="font-mono tabular-nums font-semibold text-foreground block">
                    {formatMinorUnits(acc.nativeBalanceMinor, acc.currency)}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-muted-foreground">
                    ≈ {formatMinorUnits(acc.baseBalanceMinor, baseCurrency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
          Recorded FX Snapshots ({baseCurrency} Base)
        </span>
        {latestPairs.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No FX snapshots recorded yet. Add a rate below or tell ExpenseCal &ldquo;Set USD to{' '}
            {baseCurrency} rate to 1620&rdquo;.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {latestPairs.map((snap) => {
              const rateDisplay = (Number(snap.rateScaled) / 1_000_000).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 4,
              });
              return (
                <div
                  key={snap.id}
                  className="p-2.5 bg-secondary border border-border rounded-sm flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-mono font-semibold text-foreground inline-flex items-center gap-1">
                      {snap.fromCurrency}
                      <ArrowRightLeft className="w-2.5 h-2.5 text-muted-foreground" />
                      {snap.toCurrency}
                    </span>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {snap.effectiveAt.slice(0, 10)}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-accent">
                    {rateDisplay}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <form onSubmit={handleQuickSave} className="flex items-center gap-1.5 pt-1">
        <select
          value={fromCurr}
          onChange={(e) => setFromCurr(e.target.value)}
          className="px-2 py-1.5 text-xs font-mono bg-card border border-input rounded-sm text-foreground"
        >
          {['USD', 'EUR', 'GBP', 'CAD', 'NGN']
            .filter((c) => c !== baseCurrency)
            .map((c) => (
              <option key={c} value={c}>
                1 {c} → {baseCurrency}
              </option>
            ))}
        </select>
        <input
          type="number"
          step="any"
          value={rateInput}
          onChange={(e) => setRateInput(e.target.value)}
          placeholder="Rate (e.g. 1620)"
          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono bg-card border border-input rounded-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        />
        <button
          type="submit"
          disabled={recordMutation.isPending || !rateInput.trim()}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-accent text-accent-foreground rounded-sm hover:opacity-90 disabled:opacity-50 transition"
        >
          <RefreshCw className="w-3 h-3" />
          Save
        </button>
      </form>

      {onQuickPrompt && (
        <button
          type="button"
          onClick={() =>
            onQuickPrompt(
              `Review my foreign-currency accounts and FX exposure against ${baseCurrency}`,
            )
          }
          className="w-full px-3 py-1.5 text-xs bg-secondary hover:bg-muted border border-border rounded-sm text-foreground transition"
        >
          Analyze FX exposure with AI
        </button>
      )}
    </div>
  );
}
