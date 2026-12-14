import { useAiProviderQuery, useReviewInboxQuery } from '@/queries/ai.queries';
import { ReviewInboxList } from './ReviewInboxList';
import { TextAndAlertCaptureForm } from './TextAndAlertCaptureForm';
import { VoiceAndReceiptPanel } from './VoiceAndReceiptPanel';

export function CaptureContainer() {
  const providerQuery = useAiProviderQuery();
  const inboxQuery = useReviewInboxQuery();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            AI Capture &amp; Review Inbox
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Zero-friction text, bank-alert, voice, and receipt parsing — verified in your Review Inbox
            before posting to the double-entry ledger.
          </p>
        </div>
        <span className="text-xs px-2.5 py-1 bg-card border border-border rounded-sm font-mono text-muted-foreground">
          Provider: {providerQuery.data?.activeProvider ?? '...'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <TextAndAlertCaptureForm />
          <VoiceAndReceiptPanel />
        </div>
        <div className="lg:col-span-7">
          <ReviewInboxList
            drafts={inboxQuery.data ?? []}
            isLoading={inboxQuery.isLoading}
            isError={inboxQuery.isError}
            onRetry={() => void inboxQuery.refetch()}
          />
        </div>
      </div>
    </div>
  );
}
