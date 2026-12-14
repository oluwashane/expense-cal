import { useIsMutating } from '@tanstack/react-query';
import { Maximize2, Minimize2, RotateCcw, Send, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { WorkspaceWidgetRecord } from '@/api/workspace.api';
import {
  useRemoveWorkspaceWidgetMutation,
  useResetWorkspaceMutation,
} from '@/queries/workspace.queries';
import { SCREEN_FILTER_MAP, SCREEN_FILTER_TABS, type ScreenFilter } from '../utils/screen-filters';
import { AdaptiveDailyBrief } from './AdaptiveDailyBrief';
import { AdaptiveSummaryStrip } from './AdaptiveSummaryStrip';
import { AdaptiveWidgetCard } from './AdaptiveWidgetCard';
import { WhatIfSimulatorCard } from './WhatIfSimulatorCard';

interface AdaptiveCanvasProps {
  widgets: WorkspaceWidgetRecord[];
  expanded: boolean;
  onToggleExpand: () => void;
  onClose?: () => void;
  onQuickPrompt?: (prompt: string) => void;
}

export function AdaptiveCanvas({
  widgets,
  expanded,
  onToggleExpand,
  onClose,
  onQuickPrompt,
}: AdaptiveCanvasProps) {
  const removeMutation = useRemoveWorkspaceWidgetMutation();
  const resetMutation = useResetWorkspaceMutation();
  const isLiveSyncing = useIsMutating({ mutationKey: ['operator'] }) > 0;
  const [activeFilter, setActiveFilter] = useState<ScreenFilter>('ALL');
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [quickCmd, setQuickCmd] = useState('');

  const availableTabs = useMemo(
    () =>
      SCREEN_FILTER_TABS.filter((tab) => {
        if (tab.id === 'ALL') return true;
        return widgets.some((w) =>
          SCREEN_FILTER_MAP[tab.id as Exclude<ScreenFilter, 'ALL'>].includes(w.widgetType),
        );
      }),
    [widgets],
  );

  const visibleWidgets = useMemo(() => {
    if (activeFilter === 'ALL') return widgets;
    const filtered = widgets.filter((w) => SCREEN_FILTER_MAP[activeFilter].includes(w.widgetType));
    return filtered.length > 0 ? filtered : widgets;
  }, [activeFilter, widgets]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickCmd.trim();
    if (!trimmed || !onQuickPrompt) return;
    onQuickPrompt(trimmed);
    setQuickCmd('');
  };

  return (
    <aside className={`${expanded ? 'flex-1 min-w-0' : 'w-full lg:w-[440px] xl:w-[480px] shrink-0'} border-l border-border bg-secondary/40 flex flex-col h-full`}>
      <div className="h-12 shrink-0 px-4 border-b border-border bg-card flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground truncate">
            Adaptive Screen
          </h2>
          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-sm bg-secondary border border-border text-muted-foreground">
            {widgets.length}
          </span>
          {isLiveSyncing && (
            <span className="text-[11px] font-medium text-accent animate-pulse">
              Updating live...
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleExpand}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-secondary border border-border rounded-sm text-foreground hover:bg-muted transition"
          >
            {expanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            <span className="hidden sm:inline">{expanded ? 'Dock' : 'Expand'}</span>
          </button>
          <button
            type="button"
            disabled={resetMutation.isPending}
            onClick={() => resetMutation.mutate()}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-secondary border border-border rounded-sm text-muted-foreground hover:text-foreground transition"
            title="Clear all widgets"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition"
              title="Hide screen panel"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {availableTabs.length > 2 && (
        <div className="shrink-0 px-4 py-2 border-b border-border bg-card/80 flex items-center gap-1.5 overflow-x-auto">
          {availableTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`px-2.5 py-1 text-xs rounded-sm border whitespace-nowrap transition ${
                activeFilter === tab.id
                  ? 'bg-primary text-primary-foreground border-primary font-medium'
                  : 'bg-secondary border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        <div className={`${expanded ? 'max-w-6xl mx-auto' : ''} space-y-4`}>
          <AdaptiveSummaryStrip expanded={expanded} />
          <AdaptiveDailyBrief
            simulatorOpen={simulatorOpen}
            onToggleSimulator={() => setSimulatorOpen((v) => !v)}
            onQuickPrompt={onQuickPrompt}
          />
          {simulatorOpen && <WhatIfSimulatorCard onQuickPrompt={onQuickPrompt} />}
          <div className={!expanded ? 'space-y-3.5' : visibleWidgets.length <= 1 ? 'grid grid-cols-1 gap-4 items-start' : visibleWidgets.length === 2 ? 'grid grid-cols-1 md:grid-cols-2 gap-4 items-start' : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start'}>
            {visibleWidgets.map((widget) => (
              <AdaptiveWidgetCard
                key={widget.id}
                widget={widget}
                expanded={expanded}
                isRemoving={removeMutation.isPending}
                onRemove={(id) => removeMutation.mutate(id)}
                onQuickPrompt={onQuickPrompt}
              />
            ))}
          </div>
        </div>
      </div>

      {expanded && onQuickPrompt && (
        <form onSubmit={handleQuickSubmit} className="shrink-0 px-4 py-2.5 border-t border-border bg-card">
          <div className="max-w-3xl mx-auto flex items-center gap-2">
            <input
              type="text"
              value={quickCmd}
              onChange={(e) => setQuickCmd(e.target.value)}
              placeholder="Tell ExpenseCal to edit, add, or remove anything on this screen..."
              className="flex-1 px-3 py-1.5 text-xs bg-background text-foreground border border-input rounded-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={!quickCmd.trim() || isLiveSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              Apply
            </button>
          </div>
        </form>
      )}
    </aside>
  );
}
