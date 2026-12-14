import { WorkspaceWidgetType } from '@expense-cal/shared';
import {
  ArrowRightLeft,
  Banknote,
  Bookmark,
  Brain,
  Briefcase,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Landmark,
  PieChart,
  ReceiptText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import type { WorkspaceWidgetRecord } from '@/api/workspace.api';
import { WidgetRenderer } from './WidgetRenderer';

const WIDGET_ICONS: Record<WorkspaceWidgetType, typeof Wallet> = {
  [WorkspaceWidgetType.NET_WORTH_HERO]: Wallet,
  [WorkspaceWidgetType.SAFE_TO_SPEND]: ShieldCheck,
  [WorkspaceWidgetType.OBLIGATIONS_RADAR]: CalendarClock,
  [WorkspaceWidgetType.LEAKAGE_WATCH]: ShieldAlert,
  [WorkspaceWidgetType.BUDGET_PACE]: PieChart,
  [WorkspaceWidgetType.GOAL_TRACKER]: Target,
  [WorkspaceWidgetType.GIG_PIPELINE]: Briefcase,
  [WorkspaceWidgetType.CASH_WALLET]: Banknote,
  [WorkspaceWidgetType.ACCOUNT_BALANCES]: Landmark,
  [WorkspaceWidgetType.RECENT_JOURNAL]: ReceiptText,
  [WorkspaceWidgetType.BRAIN_SIGNALS]: Brain,
  [WorkspaceWidgetType.MEMORY_BANK]: Bookmark,
  [WorkspaceWidgetType.CUSTOM_CARD]: Sparkles,
  [WorkspaceWidgetType.AUTOMATION_RULES]: Zap,
  [WorkspaceWidgetType.FX_WATCH]: ArrowRightLeft,
};

interface AdaptiveWidgetCardProps {
  widget: WorkspaceWidgetRecord;
  expanded: boolean;
  isRemoving: boolean;
  onRemove: (id: string) => void;
  onQuickPrompt?: (prompt: string) => void;
}

export function AdaptiveWidgetCard({
  widget,
  expanded,
  isRemoving,
  onRemove,
  onQuickPrompt,
}: AdaptiveWidgetCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const Icon = WIDGET_ICONS[widget.widgetType] ?? Sparkles;
  const isWide =
    expanded &&
    (widget.colSpan === 2 ||
      widget.widgetType === WorkspaceWidgetType.NET_WORTH_HERO ||
      widget.widgetType === WorkspaceWidgetType.LEAKAGE_WATCH);

  return (
    <article
      className={`group bg-card border border-border rounded-sm flex flex-col transition-colors hover:border-foreground/25 ${
        isWide ? 'md:col-span-2' : ''
      }`}
    >
      <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-border/80">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-sm bg-secondary border border-border flex items-center justify-center shrink-0 text-foreground">
            <Icon className="w-3.5 h-3.5" />
          </span>
          <h3 className="text-xs font-semibold text-foreground truncate">{widget.title}</h3>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="p-1 rounded-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition"
            title={collapsed ? 'Expand card' : 'Collapse card'}
          >
            {collapsed ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            disabled={isRemoving}
            onClick={() => onRemove(widget.id)}
            className="p-1 rounded-sm text-muted-foreground opacity-60 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive transition"
            title="Remove widget"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-4 flex-1">
          <WidgetRenderer widget={widget} onQuickPrompt={onQuickPrompt} />
        </div>
      )}
    </article>
  );
}
