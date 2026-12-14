import { CheckCircle2, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

const STAGES = [
  'Reading double-entry ledger & account balances',
  'Computing Safe-to-Spend Today & runway metrics',
  'Planning & verifying schema-validated tools',
  'Syncing Adaptive Screen & financial memory',
];

export function AiExecutionTelemetry() {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setActiveIdx(1), 650),
      window.setTimeout(() => setActiveIdx(2), 1450),
      window.setTimeout(() => setActiveIdx(3), 2400),
    ];
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, []);

  return (
    <div className="max-w-[90%] bg-card border border-border rounded-sm px-4 py-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-accent font-medium">
          ExpenseCal Operator · Live Execution
        </span>
        <span className="text-[10px] font-mono text-muted-foreground tabular-nums">
          Step {activeIdx + 1}/{STAGES.length}
        </span>
      </div>
      <div className="space-y-1.5">
        {STAGES.map((label, idx) => {
          const isDone = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          return (
            <div
              key={label}
              className={`flex items-center gap-2 text-xs transition-opacity ${
                idx > activeIdx ? 'opacity-35' : 'opacity-100'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-3.5 h-3.5 text-accent animate-spin shrink-0" />
              ) : (
                <span className="w-3.5 h-3.5 rounded-full border border-border shrink-0 inline-block" />
              )}
              <span className={isCurrent ? 'text-foreground font-medium' : 'text-muted-foreground'}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
