import { zodResolver } from '@hookform/resolvers/zod';
import { Play, ShieldCheck, Terminal } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { OperatorCommandResponse, OperatorExecutionReceipt } from '@/api/analytics.api';
import {
  useExecuteOperatorActionsMutation,
  useOperatorCommandMutation,
} from '@/queries/analytics.queries';
import {
  operatorCommandSchema,
  type OperatorCommandValues,
} from '../schemas/operator.schema';
import { OperatorResponseView } from './OperatorResponseView';

const QUICK_COMMANDS = [
  'Create a 150k monthly budget for Essential Needs',
  'Create a Car goal for 12m',
  'Add a USD Bank account',
  'I have 12k cash left, reconcile it',
];

export function OperatorCommandPanel() {
  const commandMutation = useOperatorCommandMutation();
  const executeMutation = useExecuteOperatorActionsMutation();
  const [response, setResponse] = useState<OperatorCommandResponse | null>(null);
  const [manualReceipts, setManualReceipts] = useState<OperatorExecutionReceipt[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OperatorCommandValues>({
    resolver: zodResolver(operatorCommandSchema),
    defaultValues: { prompt: '', executionMode: 'CONFIRM' },
  });

  const onSubmit = async (values: OperatorCommandValues) => {
    setManualReceipts([]);
    const res = await commandMutation.mutateAsync(values);
    setResponse(res);
  };

  const handleExecutePlan = async () => {
    if (!response || response.plannedActions.length === 0) return;
    const receipts = await executeMutation.mutateAsync(response.plannedActions);
    setManualReceipts(receipts);
  };

  const allReceipts = manualReceipts.length > 0 ? manualReceipts : (response?.receipts ?? []);

  return (
    <section className="bg-card border border-border rounded-sm p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-semibold text-foreground">
            Agentic AI Financial Operator
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-sm bg-success/10 text-success">
          <ShieldCheck className="w-3.5 h-3.5" />
          Closed Tool Registry
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        Instruct the AI to create budgets, goals, gigs, accounts, withdrawals, or reconcile cash.
        Every action is validated against PostgreSQL and double-entry invariants.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <div>
          <label htmlFor="op-prompt" className="block text-xs font-medium text-foreground mb-1">
            Command or Financial Question
            <span className="text-destructive ml-0.5" aria-hidden="true">*</span>
          </label>
          <textarea
            id="op-prompt"
            rows={3}
            placeholder="e.g. Create a 150k monthly budget for Needs, or ask about your leakage & net worth"
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
            {...register('prompt')}
          />
          {errors.prompt && <p className="text-xs text-destructive mt-1">{errors.prompt.message}</p>}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => setValue('prompt', cmd, { shouldValidate: true })}
              className="text-xs px-2.5 py-1 bg-secondary border border-border rounded-sm text-muted-foreground hover:text-foreground"
            >
              {cmd}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <select
            className="px-3 py-2 text-xs bg-background text-foreground border border-input rounded-sm"
            {...register('executionMode')}
          >
            <option value="CONFIRM">Confirm Mode (Preview plan before executing)</option>
            <option value="AUTONOMOUS">Autonomous Mode (Execute validated tools immediately)</option>
          </select>

          <button
            type="submit"
            disabled={isSubmitting || commandMutation.isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            {isSubmitting || commandMutation.isPending ? 'Planning...' : 'Run Operator'}
          </button>
        </div>
      </form>

      {commandMutation.error && (
        <p className="text-xs text-destructive">{commandMutation.error.message}</p>
      )}

      {response && (
        <OperatorResponseView
          response={response}
          receipts={allReceipts}
          isExecuting={executeMutation.isPending}
          onExecutePlan={() => void handleExecutePlan()}
        />
      )}
    </section>
  );
}
