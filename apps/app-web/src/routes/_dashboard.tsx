import { formatMinorUnits } from '@expense-cal/shared';
import { useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, Outlet, useNavigate } from '@tanstack/react-router';
import { Command, LogOut, ShieldCheck } from 'lucide-react';
import { useSafeToSpendQuery } from '@/queries/analytics.queries';
import { useCurrentUserQuery } from '@/queries/auth.queries';
import { clearAuthTokens } from '@/utils/request';
import { requireAuthenticated } from '@/utils/route-guards';

export const Route = createFileRoute('/_dashboard')({
  beforeLoad: ({ location }) => requireAuthenticated(location.href),
  component: DashboardLayout,
});

function DashboardLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const meQuery = useCurrentUserQuery();
  const safeQuery = useSafeToSpendQuery();

  const handleSignOut = async () => {
    clearAuthTokens();
    queryClient.clear();
    await navigate({ to: '/sign-in' });
  };

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <header className="h-12 shrink-0 bg-card border-b border-border px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Link to="/dashboard" className="text-base font-semibold tracking-tight text-foreground">
            ExpenseCal
          </Link>
          <span className="text-[11px] px-1.5 py-0.5 bg-secondary border border-border rounded-sm text-muted-foreground font-mono">
            {meQuery.data?.baseCurrency ?? 'NGN'}
          </span>
          {safeQuery.data && (
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 bg-secondary border border-border rounded-sm text-foreground font-mono tabular-nums">
              <ShieldCheck className="w-3 h-3 text-accent" />
              <span className="text-muted-foreground">Safe Today:</span>
              <span className="font-semibold">
                {formatMinorUnits(safeQuery.data.safeToSpendTodayMinor, safeQuery.data.baseCurrency)}
              </span>
              <span className="text-muted-foreground">·</span>
              <span className="text-accent font-medium">{safeQuery.data.healthScore}/100</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('expensecal:open-palette'))}
            className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2 py-1 bg-secondary border border-border rounded-sm text-muted-foreground hover:text-foreground transition"
            title="Open Financial Command Bar (Ctrl+K)"
          >
            <Command className="w-3 h-3" />
            <span>K</span>
          </button>
          <span className="text-xs text-muted-foreground hidden sm:inline">
            {meQuery.data?.fullName ?? ''}
          </span>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 bg-card border border-border rounded-sm text-foreground hover:bg-secondary transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>
      <main className="flex-1 min-h-0 flex overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
