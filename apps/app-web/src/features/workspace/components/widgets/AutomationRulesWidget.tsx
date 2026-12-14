import { Trash2, Zap } from 'lucide-react';
import {
  useAutomationRulesQuery,
  useDeleteAutomationRuleMutation,
} from '@/queries/analytics.queries';

interface AutomationRulesWidgetProps {
  onQuickPrompt?: (prompt: string) => void;
}

export function AutomationRulesWidget({ onQuickPrompt }: AutomationRulesWidgetProps) {
  const rulesQuery = useAutomationRulesQuery();
  const deleteMutation = useDeleteAutomationRuleMutation();
  const rules = rulesQuery.data ?? [];

  if (rulesQuery.isLoading) {
    return <div className="h-24 bg-muted rounded-sm animate-pulse" />;
  }

  if (rules.length === 0) {
    return (
      <div className="space-y-3 py-1">
        <p className="text-xs text-muted-foreground">
          No autopilot rules active yet. Tell the companion a rule like &ldquo;Whenever a gig pays
          in, route 30% to Rent&rdquo;.
        </p>
        {onQuickPrompt && (
          <button
            type="button"
            onClick={() =>
              onQuickPrompt(
                'Create an autopilot rule: whenever income arrives, route 30% to Rent Sinking Fund',
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-secondary hover:bg-muted border border-border rounded-sm text-foreground transition"
          >
            <Zap className="w-3.5 h-3.5 text-accent" />
            Add sample autopilot rule
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
      {rules.map((rule) => (
        <div
          key={rule.id}
          className="group py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
        >
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-foreground">{rule.name}</p>
            <div className="flex flex-wrap gap-1.5">
              <span className="text-[10px] font-mono px-1.5 py-0.5 bg-secondary border border-border rounded-sm text-accent">
                {rule.triggerType}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 bg-secondary border border-border rounded-sm text-muted-foreground">
                {rule.actionType}
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(rule.id)}
            className="p-1 text-muted-foreground opacity-50 group-hover:opacity-100 hover:text-destructive shrink-0 transition"
            title="Delete automation rule"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
