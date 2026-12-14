import { IngestionChannel } from '@expense-cal/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useCaptureTextMutation } from '@/queries/ai.queries';
import { captureTextSchema, type CaptureTextValues } from '../schemas/capture.schema';

const SAMPLES = [
  'Client paid 500k for API gig, withdrew 50k cash, spent 18k on fuel and 12k on shawarma delivery',
  'GTBank Alert: Acct 0123456789 Debited NGN 35,000.00 for Electricity Bill',
];

export function TextAndAlertCaptureForm() {
  const mutation = useCaptureTextMutation();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CaptureTextValues>({
    resolver: zodResolver(captureTextSchema),
    defaultValues: {
      text: '',
      channel: IngestionChannel.NATURAL_LANGUAGE,
    },
  });

  const onSubmit = async (values: CaptureTextValues) => {
    await mutation.mutateAsync(values);
    reset();
  };

  return (
    <section className="bg-card border border-border rounded-sm p-5 space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          Natural-Language &amp; Bank-Alert Capture
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Type multiple inflows, withdrawals, or expenses in one go — or paste a bank SMS alert.
          Account numbers are scrubbed automatically before AI parsing.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <div>
          <label htmlFor="cap-channel" className="block text-xs font-medium text-foreground mb-1">
            Input Type
          </label>
          <select
            id="cap-channel"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm"
            {...register('channel')}
          >
            <option value={IngestionChannel.NATURAL_LANGUAGE}>Natural-Language Quick Entry</option>
            <option value={IngestionChannel.BANK_ALERT}>Bank SMS / Email Alert Paste</option>
          </select>
        </div>

        <div>
          <label htmlFor="cap-text" className="block text-xs font-medium text-foreground mb-1">
            Describe transactions or paste alert
            <span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <textarea
            id="cap-text"
            rows={4}
            placeholder="e.g. Client paid 500k for API gig, withdrew 50k cash, spent 18k on fuel"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
            {...register('text')}
          />
          {errors.text && <p className="text-xs text-destructive mt-1">{errors.text.message}</p>}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SAMPLES.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setValue('text', sample, { shouldValidate: true })}
              className="text-xs px-2.5 py-1 bg-secondary border border-border rounded-sm text-muted-foreground hover:text-foreground"
            >
              Try Sample {idx + 1}
            </button>
          ))}
        </div>

        {mutation.error && <p className="text-xs text-destructive">{mutation.error.message}</p>}

        <button
          type="submit"
          disabled={isSubmitting || mutation.isPending}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-sm font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          {isSubmitting || mutation.isPending ? 'Extracting...' : 'Parse to Review Inbox'}
        </button>
      </form>
    </section>
  );
}
