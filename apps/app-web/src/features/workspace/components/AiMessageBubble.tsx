import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { AiChatMessage, PlannedOperatorAction } from '@/api/analytics.api';
import { reverseLedgerTransactionRequest } from '@/api/ledger.api';

const REVERSIBLE_TOOLS = new Set([
  'postTransaction',
  'setAccountBalance',
  'contributeGoal',
  'reconcileCash',
  'markObligationPaid',
]);

interface AiMessageBubbleProps {
  message: AiChatMessage;
  isExecuting: boolean;
  onExecutePlan: (actions: PlannedOperatorAction[]) => void;
}

export function AiMessageBubble({
  message,
  isExecuting,
  onExecutePlan,
}: AiMessageBubbleProps) {
  const queryClient = useQueryClient();
  const [reversingId, setReversingId] = useState<string | null>(null);
  const [reversedIds, setReversedIds] = useState<Set<string>>(() => new Set());
  const isUser = message.role === 'USER';
  const hasFinancialActivity =
    message.receiptsJson.length > 0 || message.plannedActionsJson.length > 0;

  const handleUndoReceipt = async (recordId: string) => {
    setReversingId(recordId);
    try {
      await reverseLedgerTransactionRequest(recordId, '1-click undo from AI receipt card');
      setReversedIds((prev) => new Set(prev).add(recordId));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['ledger'] }),
        queryClient.invalidateQueries({ queryKey: ['analytics'] }),
        queryClient.invalidateQueries({ queryKey: ['budgets'] }),
        queryClient.invalidateQueries({ queryKey: ['goals'] }),
        queryClient.invalidateQueries({ queryKey: ['workspace'] }),
      ]);
    } finally {
      setReversingId(null);
    }
  };

  return (
    <div className={`flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
      <div
        className={`rounded-sm text-sm leading-relaxed ${
          isUser
            ? 'max-w-[80%] bg-primary text-primary-foreground px-4 py-2.5'
            : 'max-w-[90%] bg-card text-foreground border border-border px-4 py-3'
        }`}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>

        {!isUser && hasFinancialActivity && message.citationsJson.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3 pt-2.5 border-t border-border">
            {message.citationsJson.map((c) => (
              <span
                key={c}
                className="text-[11px] px-2 py-0.5 bg-secondary border border-border rounded-sm font-mono tabular-nums text-muted-foreground"
              >
                {c}
              </span>
            ))}
          </div>
        )}

        {!isUser &&
          message.plannedActionsJson.length > 0 &&
          message.receiptsJson.length === 0 && (
            <div className="mt-3 p-3 bg-secondary border border-border rounded-sm space-y-2">
              <p className="text-xs font-semibold text-foreground">
                Verified Action Plan ({message.plannedActionsJson.length})
              </p>
              {message.plannedActionsJson.map((act, idx) => (
                <div key={idx} className="text-xs flex items-center justify-between gap-2">
                  <span>{act.summary}</span>
                  <span className="font-mono text-accent">{act.tool}</span>
                </div>
              ))}
              <button
                type="button"
                disabled={isExecuting}
                onClick={() => onExecutePlan(message.plannedActionsJson)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isExecuting ? 'Executing...' : 'Approve & Execute'}
              </button>
            </div>
          )}

        {!isUser && message.receiptsJson.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {message.receiptsJson.map((r, idx) => {
              const canUndo =
                r.status === 'EXECUTED' &&
                Boolean(r.recordId) &&
                REVERSIBLE_TOOLS.has(r.tool) &&
                /^[0-9a-f-]{36}$/i.test(r.recordId ?? '');
              const isUndone = Boolean(r.recordId && reversedIds.has(r.recordId));

              return (
                <div
                  key={idx}
                  className={`px-2.5 py-2 rounded-sm border text-xs flex items-center justify-between gap-2 ${
                    isUndone
                      ? 'bg-secondary border-border text-muted-foreground line-through'
                      : r.status === 'EXECUTED'
                        ? 'bg-success/10 border-success/20 text-success'
                        : 'bg-destructive/10 border-destructive/20 text-destructive'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-1.5">
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-card/80 border border-current/20 shrink-0">
                      {r.tool}
                    </span>
                    <span className="truncate">{r.summary}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {r.recordId && (
                      <span className="font-mono text-[10px] opacity-75">
                        {r.recordId.slice(0, 8)}
                      </span>
                    )}
                    {canUndo && r.recordId && !isUndone && (
                      <button
                        type="button"
                        disabled={reversingId === r.recordId}
                        onClick={() => void handleUndoReceipt(r.recordId!)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium bg-card text-foreground border border-border rounded-sm hover:border-destructive hover:text-destructive disabled:opacity-50 transition"
                        title="Reverse this double-entry ledger transaction"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                        {reversingId === r.recordId ? 'Undoing...' : 'Undo'}
                      </button>
                    )}
                    {isUndone && (
                      <span className="text-[10px] font-mono no-underline">Reversed</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
