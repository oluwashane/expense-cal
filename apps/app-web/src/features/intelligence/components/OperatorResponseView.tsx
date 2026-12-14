import { CheckCircle2 } from 'lucide-react';
import type { OperatorCommandResponse, OperatorExecutionReceipt } from '@/api/analytics.api';

interface OperatorResponseViewProps {
  response: OperatorCommandResponse;
  receipts: OperatorExecutionReceipt[];
  isExecuting: boolean;
  onExecutePlan: () => void;
}

export function OperatorResponseView({
  response,
  receipts,
  isExecuting,
  onExecutePlan,
}: OperatorResponseViewProps) {
  return (
    <div className="space-y-3 pt-3 border-t border-border">
      <p className="text-sm text-foreground leading-relaxed">{response.answer}</p>

      <div className="flex flex-wrap gap-1.5">
        {response.citations.map((c) => (
          <span
            key={c}
            className="text-xs px-2 py-0.5 bg-secondary border border-border rounded-sm font-mono tabular-nums text-muted-foreground"
          >
            {c}
          </span>
        ))}
      </div>

      {response.plannedActions.length > 0 && receipts.length === 0 && (
        <div className="p-3.5 bg-secondary border border-border rounded-sm space-y-2.5">
          <p className="text-xs font-semibold text-foreground">
            Verified Action Plan ({response.plannedActions.length})
          </p>
          {response.plannedActions.map((act, idx) => (
            <div key={idx} className="text-xs text-foreground flex items-center justify-between">
              <span>{act.summary}</span>
              <span className="font-mono text-accent">{act.tool}</span>
            </div>
          ))}
          <button
            type="button"
            disabled={isExecuting}
            onClick={onExecutePlan}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-sm disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isExecuting ? 'Executing...' : 'Approve & Execute Plan'}
          </button>
        </div>
      )}

      {receipts.length > 0 && (
        <div className="space-y-1.5">
          {receipts.map((r, idx) => (
            <div
              key={idx}
              className={`p-2.5 rounded-sm border text-xs flex items-center justify-between ${
                r.status === 'EXECUTED'
                  ? 'bg-success/10 border-success/20 text-success'
                  : 'bg-destructive/10 border-destructive/20 text-destructive'
              }`}
            >
              <span>
                [{r.tool}] {r.summary} — {r.detail}
              </span>
              {r.recordId && <span className="font-mono">{r.recordId.slice(0, 8)}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
