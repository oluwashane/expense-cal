import { formatMinorUnits } from '@expense-cal/shared';
import { CalendarClock, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import {
  useDeleteObligationMutation,
  useMarkObligationPaidMutation,
  useObligationsQuery,
} from '@/queries/analytics.queries';

interface ObligationsRadarWidgetProps {
  onQuickPrompt?: (prompt: string) => void;
}

export function ObligationsRadarWidget({ onQuickPrompt }: ObligationsRadarWidgetProps) {
  const query = useObligationsQuery();
  const markPaidMutation = useMarkObligationPaidMutation();
  const deleteMutation = useDeleteObligationMutation();

  if (query.isLoading) {
    return <div className="h-32 bg-muted rounded-sm animate-pulse" />;
  }

  const obligations = query.data ?? [];

  if (obligations.length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-xs text-muted-foreground leading-relaxed">
          No recurring bills or subscriptions tracked yet. Add rent, internet, or subscriptions so
          Safe-to-Spend protects them automatically.
        </p>
        {onQuickPrompt && (
          <button
            type="button"
            onClick={() =>
              onQuickPrompt(
                'Add a recurring monthly bill for Rent of 150000 due in 10 days and add the Obligations Radar widget',
              )
            }
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-secondary hover:bg-muted border border-border rounded-sm text-foreground transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Track a recurring bill with AI
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="divide-y divide-border border border-border rounded-sm bg-card">
        {obligations.map((ob) => {
          const badgeTone = ob.isOverdue
            ? 'bg-destructive/10 text-destructive border-destructive/25'
            : ob.isDueSoon
              ? 'bg-accent/10 text-accent border-accent/25'
              : 'bg-secondary text-muted-foreground border-border';

          const dueText = ob.isOverdue
            ? `Overdue ${Math.abs(ob.daysUntilDue)}d`
            : ob.daysUntilDue === 0
              ? 'Due today'
              : `In ${ob.daysUntilDue}d`;

          return (
            <div key={ob.id} className="p-2.5 flex items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <p className="text-xs font-medium text-foreground truncate">{ob.name}</p>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-xs font-mono tabular-nums font-semibold text-foreground">
                    {formatMinorUnits(ob.amountMinor, ob.currency)}
                  </span>
                  <span className="text-[10px] uppercase font-mono text-muted-foreground">
                    /{ob.cadence.toLowerCase()}
                  </span>
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-sm border ${badgeTone}`}>
                    {dueText}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={markPaidMutation.isPending}
                  onClick={() => markPaidMutation.mutate(ob.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-accent text-accent-foreground rounded-sm hover:opacity-90 disabled:opacity-50 transition"
                  title="Post balanced payment and advance next due date"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  Pay
                </button>
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(ob.id)}
                  className="p-1 text-muted-foreground hover:text-destructive rounded-sm transition"
                  title="Archive recurring obligation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {onQuickPrompt && (
        <button
          type="button"
          onClick={() =>
            onQuickPrompt(
              'Review my recurring bills and tell me if any subscriptions are draining my cashflow',
            )
          }
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs bg-secondary hover:bg-muted border border-border rounded-sm text-foreground transition"
        >
          Audit subscriptions for drift
        </button>
      )}
    </div>
  );
}
