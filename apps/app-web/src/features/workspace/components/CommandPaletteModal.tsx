import { formatMinorUnits } from '@expense-cal/shared';
import {
  AlertTriangle,
  ArrowRightLeft,
  CalendarClock,
  Download,
  FileText,
  LayoutPanelLeft,
  MessageSquarePlus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { exportLedgerRequest } from '@/api/ledger.api';
import { useLeakageSummaryQuery, useSafeToSpendQuery } from '@/queries/analytics.queries';
import { useNetWorthQuery } from '@/queries/ledger.queries';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onRunPrompt: (prompt: string) => void;
  onNewChat: () => void;
  onToggleScreen: () => void;
}

interface PaletteItem {
  id: string;
  label: string;
  hint: string;
  group: 'AI Commands' | 'Workspace' | 'Exports';
  icon: typeof Sparkles;
  run: () => void | Promise<void>;
}

export function CommandPaletteModal({
  open,
  onClose,
  onRunPrompt,
  onNewChat,
  onToggleScreen,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const netWorthQuery = useNetWorthQuery();
  const safeQuery = useSafeToSpendQuery();
  const leakageQuery = useLeakageSummaryQuery(30);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const handleDownloadCsv = async () => {
    setBusyId('export-csv');
    try {
      const res = await exportLedgerRequest('csv');
      const csv = res.content ?? '';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `expensecal-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onClose();
    } finally {
      setBusyId(null);
    }
  };

  const handlePrintDossier = () => {
    const nw = netWorthQuery.data;
    const safe = safeQuery.data;
    const leak = leakageQuery.data;
    const curr = safe?.baseCurrency ?? nw?.baseCurrency ?? 'NGN';
    const win = window.open('', '_blank', 'width=900,height=720');
    if (!win) return;

    const obligationsRows = (safe?.upcomingObligations ?? [])
      .map(
        (ob) =>
          `<tr><td>${ob.name}</td><td>${ob.cadence}</td><td>${ob.nextDueDate.slice(0, 10)}</td><td style="text-align:right;font-family:monospace">${formatMinorUnits(ob.amountMinor, ob.currency)}</td></tr>`,
      )
      .join('');

    win.document.write(`<!doctype html>
<html>
<head>
  <title>ExpenseCal Financial Dossier — ${new Date().toISOString().slice(0, 10)}</title>
  <style>
    body { font-family: 'IBM Plex Sans', system-ui, sans-serif; color: #09090B; margin: 40px; }
    h1 { font-size: 22px; margin: 0 0 4px; }
    .meta { color: #71717A; font-size: 12px; margin-bottom: 24px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 28px; }
    .card { border: 1px solid #E4E4E7; border-radius: 3px; padding: 12px; }
    .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #71717A; }
    .val { font-family: 'IBM Plex Mono', monospace; font-size: 18px; font-weight: 600; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
    th, td { border-bottom: 1px solid #E4E4E7; padding: 8px 6px; text-align: left; }
    th { font-size: 11px; text-transform: uppercase; color: #71717A; }
    @media print { body { margin: 20px; } }
  </style>
</head>
<body>
  <h1>ExpenseCal — Financial Dossier</h1>
  <div class="meta">Generated ${new Date().toLocaleString()} · Verified Double-Entry Ledger (${curr})</div>
  <div class="grid">
    <div class="card"><div class="label">Net Worth</div><div class="val">${nw ? formatMinorUnits(nw.netWorthMinor, curr) : '—'}</div></div>
    <div class="card"><div class="label">Safe to Spend Today</div><div class="val">${safe ? formatMinorUnits(safe.safeToSpendTodayMinor, curr) : '—'}</div></div>
    <div class="card"><div class="label">Cash Runway</div><div class="val">${safe ? (safe.runwayDays >= 999 ? '999+ days' : `${safe.runwayDays} days`) : '—'}</div></div>
    <div class="card"><div class="label">Health Score</div><div class="val">${safe ? `${safe.healthScore}/100` : '—'}</div></div>
  </div>
  <div class="grid">
    <div class="card"><div class="label">30d Inflow</div><div class="val">${leak ? formatMinorUnits(leak.totalInflowMinor, curr) : '—'}</div></div>
    <div class="card"><div class="label">30d Spend</div><div class="val">${leak ? formatMinorUnits(leak.totalExpenseMinor, curr) : '—'}</div></div>
    <div class="card"><div class="label">30d Leakage</div><div class="val">${leak ? formatMinorUnits(leak.totalLeakageMinor, curr) : '—'}</div></div>
    <div class="card"><div class="label">30d Obligations</div><div class="val">${safe ? formatMinorUnits(safe.upcomingObligations30dMinor, curr) : '—'}</div></div>
  </div>
  <h2 style="font-size:15px;margin-top:20px;">Upcoming Recurring Obligations</h2>
  <table>
    <thead><tr><th>Obligation</th><th>Cadence</th><th>Next Due</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>${obligationsRows || '<tr><td colspan="4" style="color:#71717A">No active recurring obligations recorded.</td></tr>'}</tbody>
  </table>
  <script>window.onload = () => window.print();</script>
</body>
</html>`);
    win.document.close();
    onClose();
  };

  const items = useMemo<PaletteItem[]>(
    () => [
      {
        id: 'safe-to-spend',
        label: 'Show Safe-to-Spend & Runway Widget',
        hint: 'Compose Safe-to-Spend + 14-day burn pulse onto Adaptive Screen',
        group: 'AI Commands',
        icon: ShieldCheck,
        run: () => {
          onRunPrompt('Show my Safe-to-Spend Today widget and explain my daily runway');
          onClose();
        },
      },
      {
        id: 'obligations-radar',
        label: 'Show Recurring Bills & Subscriptions Radar',
        hint: 'Inspect upcoming rent, internet, and subscriptions',
        group: 'AI Commands',
        icon: CalendarClock,
        run: () => {
          onRunPrompt('Add the Obligations Radar widget and review my upcoming recurring bills');
          onClose();
        },
      },
      {
        id: 'fx-watch',
        label: 'Show Multi-Currency FX Rates & Exposure',
        hint: 'View foreign-currency accounts and update FX rate snapshots',
        group: 'AI Commands',
        icon: ArrowRightLeft,
        run: () => {
          onRunPrompt('Add the FX Watch widget and show my multi-currency FX rates');
          onClose();
        },
      },
      {
        id: 'leakage-audit',
        label: 'Run 30-Day Leakage & Cash-Gap Diagnosis',
        hint: 'Identify micro-spends, impulse leaks, and cash wallet gaps',
        group: 'AI Commands',
        icon: Sparkles,
        run: () => {
          onRunPrompt('Analyze my last 30 days for hidden leakages, micro-spends, and cash gaps');
          onClose();
        },
      },
      {
        id: 'survival-mode',
        label: 'Activate Survival Mode (Cash Runway Lockdown)',
        hint: 'Pause non-essential Wants budgets and display emergency runway',
        group: 'AI Commands',
        icon: AlertTriangle,
        run: () => {
          onRunPrompt('Activate survival mode right now');
          onClose();
        },
      },
      {
        id: 'undo-last',
        label: 'Undo Last AI Action',
        hint: 'Reverse the most recent executed ledger or workspace action',
        group: 'AI Commands',
        icon: RotateCcw,
        run: () => {
          onRunPrompt('Undo my last action');
          onClose();
        },
      },
      {
        id: 'new-chat',
        label: 'Start New Conversation',
        hint: 'Open a fresh thread while preserving your ledger & screen',
        group: 'Workspace',
        icon: MessageSquarePlus,
        run: () => {
          onNewChat();
          onClose();
        },
      },
      {
        id: 'toggle-screen',
        label: 'Toggle Adaptive Screen Panel',
        hint: 'Show or hide your live financial widgets',
        group: 'Workspace',
        icon: LayoutPanelLeft,
        run: () => {
          onToggleScreen();
          onClose();
        },
      },
      {
        id: 'export-csv',
        label: 'Export Full Double-Entry Ledger (CSV)',
        hint: 'Download verified PostgreSQL transactions for Excel or tax filing',
        group: 'Exports',
        icon: Download,
        run: handleDownloadCsv,
      },
      {
        id: 'print-dossier',
        label: 'Print / Save Financial Dossier (PDF)',
        hint: 'Clean monthly wealth, Safe-to-Spend, and obligations statement',
        group: 'Exports',
        icon: FileText,
        run: handlePrintDossier,
      },
    ],
    [onClose, onNewChat, onRunPrompt, onToggleScreen, netWorthQuery.data, safeQuery.data, leakageQuery.data],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.hint.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q),
    );
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-foreground/30 flex items-start justify-center pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-card border border-border rounded-sm shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3.5 py-2.5 border-b border-border flex items-center gap-2.5">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && filtered[0]) {
                void filtered[0].run();
              }
            }}
            placeholder="Type a command, search exports, or jump anywhere..."
            className="w-full text-sm bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-border">
          {filtered.length === 0 ? (
            <p className="p-4 text-xs text-muted-foreground text-center">
              No matching commands.
            </p>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void item.run()}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-secondary/70 flex items-center justify-between gap-3 transition disabled:opacity-50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 text-accent shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{item.hint}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 bg-secondary border border-border rounded-sm text-muted-foreground shrink-0">
                    {busyId === item.id ? 'Working...' : item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
