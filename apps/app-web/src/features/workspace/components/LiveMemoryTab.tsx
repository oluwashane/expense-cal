import { Trash2 } from 'lucide-react';
import { useAiMemoriesQuery, useForgetMemoryMutation } from '@/queries/analytics.queries';

export function LiveMemoryTab() {
  const memoryQuery = useAiMemoriesQuery();
  const forgetMutation = useForgetMemoryMutation();

  if (memoryQuery.isLoading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3].map((s) => (
          <div key={s} className="h-12 bg-muted rounded-sm animate-pulse" />
        ))}
      </div>
    );
  }

  const memories = memoryQuery.data ?? [];

  if (memories.length === 0) {
    return (
      <p className="text-xs text-muted-foreground leading-relaxed">
        As you talk to ExpenseCal about your gigs, rent schedule, car goal, and spending habits, it
        builds persistent financial memory here automatically.
      </p>
    );
  }

  return (
    <div className="divide-y divide-border">
      {memories.map((m) => (
        <div
          key={m.id}
          className="group py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
        >
          <div className="space-y-1 min-w-0">
            <span className="inline-block text-[10px] font-mono px-1.5 py-0.5 bg-secondary border border-border rounded-sm text-accent">
              {m.category}
            </span>
            <p className="text-xs text-foreground leading-relaxed">{m.fact}</p>
          </div>
          <button
            type="button"
            disabled={forgetMutation.isPending}
            onClick={() => forgetMutation.mutate(m.id)}
            className="p-1 text-muted-foreground opacity-50 group-hover:opacity-100 hover:text-destructive shrink-0 transition"
            title="Forget memory"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
