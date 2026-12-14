import { formatMinorUnits } from '@expense-cal/shared';
import { Brain, CalendarClock, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import {
  useMarkObligationPaidMutation,
  useSafeToSpendQuery,
} from '@/queries/analytics.queries';
import {
  useAcceptBrainSignalMutation,
  useBrainStateQuery,
  useDismissBrainSignalMutation,
} from '@/queries/brain.queries';

const STARTER_PROMPTS = [
  'Show my Safe-to-Spend Today widget, Obligations Radar, and FX Watch on my screen',
  'Add monthly Rent of 150k due in 10 days and Starlink of 38k due in 5 days',
  'Set USD to NGN FX rate to 1620 and show my multi-currency exposure',
  'Auto-route 20% of every paid gig into my Goal Fund and audit my last 30 days',
];

interface EmptyCompanionPromptsProps {
  onSelectPrompt: (prompt: string) => void;
}

export function EmptyCompanionPrompts({ onSelectPrompt }: EmptyCompanionPromptsProps) {
  const safeQuery = useSafeToSpendQuery();
  const brainQuery = useBrainStateQuery();
  const markPaidMutation = useMarkObligationPaidMutation();
  const acceptSignalMutation = useAcceptBrainSignalMutation();
  const dismissSignalMutation = useDismissBrainSignalMutation();

  const pulse = safeQuery.data;
  const nextBill = pulse?.upcomingObligations?.[0] ?? null;
  const topSignal = brainQuery.data?.signals?.[0] ?? null;

  return (
    <div className="h-full flex flex-col items-center justify-center py-8 px-2">
      <div className="max-w-xl w-full space-y-4 text-center">
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Good to see you. Here is your live financial pulse.
          </h1>
          <p className="text-sm text-muted-foreground">
            Speak, type, or drop a receipt/CSV below. ExpenseCal guards your bills and updates your
            Adaptive Screen in real time.
          </p>
        </div>

        {pulse && (
          <div className="space-y-2 text-left">
            <div className="grid grid-cols-3 gap-2">
              <div className="p-3 bg-primary text-primary-foreground rounded-sm border border-primary">
                <span className="text-[10px] uppercase tracking-wider opacity-75 block">
                  Safe Today
                </span>
                <p className="text-sm font-semibold font-mono tabular-nums mt-0.5 truncate">
                  {formatMinorUnits(pulse.safeToSpendTodayMinor, pulse.baseCurrency)}
                </p>
              </div>
              <div className="p-3 bg-card rounded-sm border border-border">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
                  Cash Runway
                </span>
                <p className="text-sm font-semibold font-mono tabular-nums text-foreground mt-0.5">
                  {pulse.runwayDays >= 999 ? '999+ days' : `${pulse.runwayDays} days`}
                </p>
              </div>
              <div className="p-3 bg-card rounded-sm border border-border">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
                  Health Score
                </span>
                <p className="text-sm font-semibold font-mono tabular-nums text-accent mt-0.5 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {pulse.healthScore}/100
                </p>
              </div>
            </div>

            {nextBill && (
              <div className="px-3 py-2.5 bg-card border border-border rounded-sm flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <CalendarClock className="w-4 h-4 text-accent shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">
                      Next Bill: {nextBill.name} ({formatMinorUnits(nextBill.amountMinor, nextBill.currency)})
                    </p>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      {nextBill.isOverdue
                        ? `Overdue by ${Math.abs(nextBill.daysUntilDue)}d`
                        : nextBill.daysUntilDue === 0
                          ? 'Due today'
                          : `Due in ${nextBill.daysUntilDue}d`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={markPaidMutation.isPending}
                  onClick={() => markPaidMutation.mutate(nextBill.id)}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-accent text-accent-foreground rounded-sm hover:opacity-90 disabled:opacity-50 transition"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  Mark Paid
                </button>
              </div>
            )}

            {topSignal && (
              <div className="px-3 py-2.5 bg-secondary/70 border border-border rounded-sm flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Brain className="w-4 h-4 text-accent shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{topSignal.title}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {topSignal.explanation}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={acceptSignalMutation.isPending}
                    onClick={() => acceptSignalMutation.mutate(topSignal.id)}
                    className="px-2 py-1 text-[11px] font-medium bg-card border border-border rounded-sm text-foreground hover:border-accent transition"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    disabled={dismissSignalMutation.isPending}
                    onClick={() => dismissSignalMutation.mutate(topSignal.id)}
                    className="p-1 text-muted-foreground hover:text-foreground"
                    title="Dismiss signal"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
          {STARTER_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => onSelectPrompt(sample)}
              className="text-xs leading-relaxed p-3.5 bg-card border border-border rounded-sm text-foreground hover:border-accent hover:bg-secondary/40 transition"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
