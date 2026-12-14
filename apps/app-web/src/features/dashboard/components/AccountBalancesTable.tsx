import { formatMinorUnits } from '@expense-cal/shared';
import { ShieldCheck } from 'lucide-react';
import type { AccountBalance } from '@/api/ledger.api';

interface AccountBalancesTableProps {
  accounts: AccountBalance[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function AccountBalancesTable({
  accounts,
  isLoading,
  isError,
  onRetry,
}: AccountBalancesTableProps) {
  return (
    <section className="lg:col-span-2 bg-card border border-border rounded-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-foreground">
          Accounts &amp; Computed Ledger Balances
        </h2>
        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-sm bg-success/10 text-success">
          <ShieldCheck className="w-3.5 h-3.5" />
          Zero-Drift Ledger
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="h-9 bg-muted rounded-sm animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-sm flex items-center justify-between">
          <p className="text-xs text-destructive">Failed to load account balances.</p>
          <button
            type="button"
            onClick={onRetry}
            className="text-xs font-medium px-2.5 py-1 bg-card border border-border rounded-sm"
          >
            Retry
          </button>
        </div>
      ) : accounts.length === 0 ? (
        <p className="text-sm text-muted-foreground">No active accounts found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2 font-medium">Account</th>
                <th className="py-2 font-medium">Type</th>
                <th className="py-2 font-medium text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {accounts.map((acc) => (
                <tr key={acc.accountId}>
                  <td className="py-2.5 font-medium text-foreground">{acc.name}</td>
                  <td className="py-2.5 text-xs text-muted-foreground">{acc.type}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-foreground">
                    {formatMinorUnits(acc.nativeBalanceMinor, acc.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
