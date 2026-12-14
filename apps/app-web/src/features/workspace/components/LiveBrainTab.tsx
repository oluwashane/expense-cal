import { BrainSignalSeverity, formatMinorUnits } from '@expense-cal/shared';
import { Check, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { useCurrentUserQuery } from '@/queries/auth.queries';
import {
  useAcceptBrainSignalMutation,
  useBrainStateQuery,
  useDismissBrainSignalMutation,
  useSynthesizeBrainMutation,
} from '@/queries/brain.queries';

export function LiveBrainTab() {
  const meQuery = useCurrentUserQuery();
  const brainQuery = useBrainStateQuery();
  const synthesizeMutation = useSynthesizeBrainMutation();
  const acceptMutation = useAcceptBrainSignalMutation();
  const dismissMutation = useDismissBrainSignalMutation();

  const baseCurrency = meQuery.data?.baseCurrency ?? 'NGN';

  if (brainQuery.isLoading) {
    return <div className="h-32 bg-muted rounded-sm animate-pulse" />;
  }

  const profile = brainQuery.data?.profile;
  const signals = brainQuery.data?.signals ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        {profile ? (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
                Daily Burn Baseline
              </span>
              <span className="font-mono tabular-nums font-semibold text-foreground">
                {formatMinorUnits(profile.baselineDailyBurnMinor, baseCurrency)}
              </span>
            </div>
            <div className="pl-3 border-l border-border">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
                Feedback Learned
              </span>
              <span className="font-mono tabular-nums text-foreground">
                {profile.signalsAccepted} accepted · {profile.signalsDismissed} dismissed
              </span>
            </div>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">Adaptive Profile</span>
        )}

        <button
          type="button"
          disabled={synthesizeMutation.isPending}
          onClick={() => synthesizeMutation.mutate()}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-secondary border border-border rounded-sm text-foreground hover:bg-muted disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3 h-3 ${synthesizeMutation.isPending ? 'animate-spin' : ''}`} />
          Run Cycle
        </button>
      </div>

      {signals.length === 0 ? (
        <p className="text-xs text-muted-foreground py-2 border-t border-border">
          No active Brain Signals right now. As you log gigs, withdrawals, and spending, the Brain
          will surface Critic-verified actions here.
        </p>
      ) : (
        <div className="divide-y divide-border border-t border-border">
          {signals.map((sig) => (
            <div key={sig.id} className="py-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-xs font-semibold text-foreground">{sig.title}</h4>
                <span
                  className={`text-[10px] font-mono font-medium px-1.5 py-0.5 rounded-sm shrink-0 ${
                    sig.severity === BrainSignalSeverity.CRITICAL
                      ? 'bg-destructive/10 text-destructive'
                      : sig.severity === BrainSignalSeverity.WARNING
                        ? 'bg-warning/10 text-warning'
                        : 'bg-success/10 text-success'
                  }`}
                >
                  {sig.severity}
                </span>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">{sig.explanation}</p>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] text-success">
                  <ShieldCheck className="w-3 h-3" />
                  Critic Verified
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={dismissMutation.isPending}
                    onClick={() => dismissMutation.mutate(sig.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-secondary border border-border rounded-sm text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-3 h-3" />
                    Dismiss
                  </button>
                  <button
                    type="button"
                    disabled={acceptMutation.isPending}
                    onClick={() => acceptMutation.mutate(sig.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50"
                  >
                    <Check className="w-3 h-3" />
                    {sig.suggestedActionsJson.length > 0 ? 'Accept & Execute' : 'Acknowledge'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
