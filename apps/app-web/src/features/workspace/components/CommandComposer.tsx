import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileSpreadsheet, Image as ImageIcon, Mic, MicOff, Paperclip, Send, X } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  approveDraftRequest,
  captureCsvRequest,
  captureReceiptRequest,
  type IngestionDraft,
  rejectDraftRequest,
} from '@/api/ai.api';
import { useVoiceInput } from '../hooks/use-voice-input';

const commandSchema = z.object({
  prompt: z.string().trim().min(2, 'Speak or type what is on your mind').max(2000),
  executionMode: z.enum(['AUTONOMOUS', 'CONFIRM']),
});

export type CommandExecutionMode = z.infer<typeof commandSchema>['executionMode'];

interface CommandComposerProps {
  isPending: boolean;
  errorMessage?: string;
  onSend: (prompt: string, executionMode: CommandExecutionMode) => Promise<void>;
}

export function CommandComposer({ isPending, errorMessage, onSend }: CommandComposerProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [ingesting, setIngesting] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);
  const [pendingDraft, setPendingDraft] = useState<IngestionDraft | null>(null);
  const [approving, setApproving] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof commandSchema>>({
    resolver: zodResolver(commandSchema),
    defaultValues: { prompt: '', executionMode: 'AUTONOMOUS' },
  });

  const currentMode = watch('executionMode');

  const submitText = useCallback(
    async (text: string, mode: CommandExecutionMode) => {
      await onSend(text, mode);
      reset({ prompt: '', executionMode: mode });
    },
    [onSend, reset],
  );

  const handleTranscript = useCallback(
    (text: string) => setValue('prompt', text, { shouldValidate: true }),
    [setValue],
  );

  const handleVoiceAutoSend = useCallback(
    (finalText: string) => {
      void submitText(finalText, getValues('executionMode'));
    },
    [getValues, submitText],
  );

  const { listening, transcribing, voiceError, toggleVoice } = useVoiceInput(
    handleTranscript,
    handleVoiceAutoSend,
  );

  const processFile = useCallback(async (file: File) => {
    setIngestError(null);
    setIngesting(true);
    try {
      const isCsv =
        file.name.toLowerCase().endsWith('.csv') ||
        file.type === 'text/csv' ||
        file.type === 'application/vnd.ms-excel';
      const isImage = file.type.startsWith('image/');

      if (isCsv) {
        const csvText = await file.text();
        const res = await captureCsvRequest({ csvText, fileName: file.name });
        setPendingDraft(res.draft);
      } else if (isImage) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const raw = String(reader.result ?? '');
            const idx = raw.indexOf(',');
            resolve(idx >= 0 ? raw.slice(idx + 1) : raw);
          };
          reader.onerror = () => reject(new Error('Could not read image file.'));
          reader.readAsDataURL(file);
        });
        const draft = await captureReceiptRequest({
          imageBase64: base64,
          mimeType: file.type || 'image/jpeg',
          hint: getValues('prompt')?.trim() || undefined,
        });
        setPendingDraft(draft);
      } else {
        setIngestError('Attach a receipt/bank-alert image (PNG, JPG, WebP) or a .csv bank statement.');
      }
    } catch (err) {
      setIngestError(err instanceof Error ? err.message : 'Failed to parse attachment.');
    } finally {
      setIngesting(false);
    }
  }, [getValues]);

  const handleApproveDraft = async () => {
    if (!pendingDraft) return;
    setApproving(true);
    setIngestError(null);
    try {
      await approveDraftRequest(pendingDraft.id);
      setPendingDraft(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['ledger'] }),
        queryClient.invalidateQueries({ queryKey: ['analytics'] }),
        queryClient.invalidateQueries({ queryKey: ['budgets'] }),
        queryClient.invalidateQueries({ queryKey: ['goals'] }),
        queryClient.invalidateQueries({ queryKey: ['brain'] }),
        queryClient.invalidateQueries({ queryKey: ['workspace'] }),
      ]);
    } catch (err) {
      setIngestError(err instanceof Error ? err.message : 'Failed to post entries.');
    } finally {
      setApproving(false);
    }
  };

  const handleDismissDraft = async () => {
    if (!pendingDraft) return;
    try {
      await rejectDraftRequest(pendingDraft.id);
    } catch {
      // ignore if already dismissed
    }
    setPendingDraft(null);
  };

  const onSubmit = async (values: z.infer<typeof commandSchema>) => {
    await submitText(values.prompt, values.executionMode);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) void processFile(file);
      }}
      className="shrink-0 border-t border-border bg-card px-4 py-3"
      noValidate
    >
      <div className="max-w-3xl mx-auto w-full space-y-2">
        {pendingDraft && (
          <div className="p-3 bg-secondary border border-accent/40 rounded-sm space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                {pendingDraft.provider === 'deterministic-csv-parser' ? (
                  <FileSpreadsheet className="w-3.5 h-3.5 text-accent" />
                ) : (
                  <ImageIcon className="w-3.5 h-3.5 text-accent" />
                )}
                <span>
                  Extracted {pendingDraft.proposedFlows.length} ledger{' '}
                  {pendingDraft.proposedFlows.length === 1 ? 'entry' : 'entries'}
                </span>
                <span className="text-[10px] font-mono text-muted-foreground">
                  ({Math.round(pendingDraft.confidence * 100)}% conf)
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleDismissDraft()}
                className="p-0.5 text-muted-foreground hover:text-foreground"
                title="Discard extracted draft"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="max-h-32 overflow-y-auto divide-y divide-border bg-card border border-border rounded-sm">
              {pendingDraft.proposedFlows.slice(0, 8).map((flow, idx) => (
                <div key={idx} className="px-2.5 py-1.5 text-xs flex items-center justify-between gap-2">
                  <span className="truncate text-foreground">{flow.description}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    {flow.lifeBucket && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 bg-secondary border border-border rounded-sm text-muted-foreground">
                        {flow.lifeBucket}
                      </span>
                    )}
                    <span className="font-mono tabular-nums font-semibold text-foreground">
                      {flow.currency} {flow.amount}
                    </span>
                  </div>
                </div>
              ))}
              {pendingDraft.proposedFlows.length > 8 && (
                <div className="px-2.5 py-1 text-[11px] text-muted-foreground">
                  + {pendingDraft.proposedFlows.length - 8} more entries
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => void handleDismissDraft()}
                className="px-2.5 py-1 text-xs bg-card border border-border rounded-sm text-muted-foreground hover:text-foreground transition"
              >
                Discard
              </button>
              <button
                type="button"
                disabled={approving}
                onClick={() => void handleApproveDraft()}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-accent text-accent-foreground rounded-sm hover:opacity-95 disabled:opacity-50 transition"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {approving ? 'Posting...' : 'Approve & Post to Ledger'}
              </button>
            </div>
          </div>
        )}

        <div
          className={`border rounded-sm bg-background focus-within:ring-2 focus-within:ring-ring p-2.5 space-y-2 transition ${
            dragOver ? 'border-accent bg-accent/5' : 'border-input'
          }`}
        >
          <textarea
            rows={2}
            placeholder="Message ExpenseCal, paste a receipt screenshot, or drop a .csv statement..."
            onPaste={(e) => {
              const items = e.clipboardData?.items;
              if (!items) return;
              for (const item of Array.from(items)) {
                if (item.type.startsWith('image/')) {
                  const file = item.getAsFile();
                  if (file) {
                    e.preventDefault();
                    void processFile(file);
                    break;
                  }
                }
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSubmit(onSubmit)();
              }
            }}
            className="w-full text-sm bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none resize-none"
            {...register('prompt')}
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processFile(file);
              e.target.value = '';
            }}
          />

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setValue('executionMode', currentMode === 'AUTONOMOUS' ? 'CONFIRM' : 'AUTONOMOUS')
                }
                className="text-[11px] px-2 py-1 rounded-sm bg-secondary border border-border text-muted-foreground hover:text-foreground transition"
                title="Toggle whether AI applies ledger actions automatically or asks first"
              >
                Mode: {currentMode === 'AUTONOMOUS' ? 'Auto' : 'Confirm'}
              </button>
              <button
                type="button"
                disabled={ingesting}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-sm bg-secondary border border-border text-muted-foreground hover:text-foreground transition disabled:opacity-50"
                title="Attach a receipt photo, bank alert screenshot, or .csv bank statement"
              >
                <Paperclip className="w-3 h-3" />
                {ingesting ? 'Parsing...' : 'Receipt / CSV'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleVoice}
                disabled={transcribing}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border rounded-sm transition ${
                  listening
                    ? 'bg-destructive/10 border-destructive/30 text-destructive font-medium'
                    : 'bg-secondary border-border text-foreground hover:bg-muted'
                }`}
              >
                {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {transcribing ? 'Transcribing...' : listening ? 'Listening...' : 'Speak'}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isPending || transcribing}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-accent text-accent-foreground rounded-sm hover:opacity-95 disabled:opacity-50 transition"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </div>
          </div>
        </div>
        {errors.prompt && <p className="text-xs text-destructive">{errors.prompt.message}</p>}
        {voiceError && <p className="text-xs text-destructive">{voiceError}</p>}
        {ingestError && <p className="text-xs text-destructive">{ingestError}</p>}
        {errorMessage && <p className="text-xs text-destructive">{errorMessage}</p>}
      </div>
    </form>
  );
}
