import { IngestionStatus } from '@expense-cal/shared';
import { Check, X } from 'lucide-react';
import type { IngestionDraft } from '@/api/ai.api';
import { useApproveDraftMutation, useRejectDraftMutation } from '@/queries/ai.queries';

interface ReviewInboxListProps {
  drafts: IngestionDraft[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function ReviewInboxList({ drafts, isLoading, isError, onRetry }: ReviewInboxListProps) {
  const approveMutation = useApproveDraftMutation();
  const rejectMutation = useRejectDraftMutation();

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((s) => (
          <div key={s} className="h-32 bg-muted border border-border rounded-sm animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-sm flex items-center justify-between">
        <p className="text-xs text-destructive">Failed to load Review Inbox.</p>
        <button
          type="button"
          onClick={onRetry}
          className="text-xs font-medium px-2.5 py-1 bg-card border border-border rounded-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  if (drafts.length === 0) {
    return (
      <div className="p-6 bg-card border border-border rounded-sm text-sm text-muted-foreground">
        Review Inbox is empty. Capture a sentence, bank alert, voice note, or receipt on the left.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {approveMutation.error && (
        <div className="p-3 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-sm">
          {approveMutation.error.message}
        </div>
      )}

      {drafts.map((draft) => (
        <article key={draft.id} className="bg-card border border-border rounded-sm p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2 py-0.5 bg-secondary border border-border rounded-sm font-medium text-foreground">
                {draft.channel}
              </span>
              <span className="text-muted-foreground font-mono">
                {draft.provider} · {(draft.confidence * 100).toFixed(0)}% conf
              </span>
            </div>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-sm ${
                draft.status === IngestionStatus.APPROVED
                  ? 'bg-success/10 text-success'
                  : draft.status === IngestionStatus.REJECTED
                    ? 'bg-destructive/10 text-destructive'
                    : 'bg-warning/10 text-warning'
              }`}
            >
              {draft.status}
            </span>
          </div>

          <p className="text-xs text-muted-foreground bg-secondary p-2.5 rounded-sm border border-border">
            “{draft.rawInput}”
          </p>

          {draft.proposedFlows.length > 0 ? (
            <div className="divide-y divide-border border border-border rounded-sm">
              {draft.proposedFlows.map((flow, idx) => (
                <div key={idx} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-medium text-foreground">{flow.description}</p>
                    <p className="text-muted-foreground mt-0.5">
                      DR {flow.debitAccountName} ← CR {flow.creditAccountName}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums font-semibold text-foreground">
                    {flow.currency} {flow.amount}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No structured transactions extracted (configure an AI provider key or add a clearer amount).
            </p>
          )}

          {draft.status === IngestionStatus.PENDING_REVIEW && (
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={rejectMutation.isPending}
                onClick={() => rejectMutation.mutate(draft.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-card border border-border text-foreground rounded-sm hover:bg-secondary"
              >
                <X className="w-3.5 h-3.5" />
                Reject
              </button>
              <button
                type="button"
                disabled={approveMutation.isPending || draft.proposedFlows.length === 0}
                onClick={() => approveMutation.mutate(draft.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                Approve &amp; Post ({draft.proposedFlows.length})
              </button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
