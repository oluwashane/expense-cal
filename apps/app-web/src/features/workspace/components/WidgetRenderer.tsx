import { WorkspaceWidgetType } from '@expense-cal/shared';
import type { WorkspaceWidgetRecord } from '@/api/workspace.api';
import { LiveBrainTab } from './LiveBrainTab';
import { LiveMemoryTab } from './LiveMemoryTab';
import { AutomationRulesWidget } from './widgets/AutomationRulesWidget';
import {
  AccountBalancesWidget,
  CashWalletWidget,
  GigPipelineWidget,
  RecentJournalWidget,
} from './widgets/CashActivityWidgets';
import { BudgetPaceWidget, GoalTrackerWidget } from './widgets/GoalsBudgetWidgets';
import { CustomCardWidget } from './widgets/CustomCardWidget';
import { FxWatchWidget } from './widgets/FxWatchWidget';
import { LeakageWatchWidget } from './widgets/LeakageWatchWidget';
import { NetWorthWidget } from './widgets/NetWorthWidget';
import { ObligationsRadarWidget } from './widgets/ObligationsRadarWidget';
import { SafeToSpendWidget } from './widgets/SafeToSpendWidget';

interface WidgetRendererProps {
  widget: WorkspaceWidgetRecord;
  onQuickPrompt?: (prompt: string) => void;
}

export function WidgetRenderer({ widget, onQuickPrompt }: WidgetRendererProps) {
  switch (widget.widgetType) {
    case WorkspaceWidgetType.NET_WORTH_HERO:
      return <NetWorthWidget />;
    case WorkspaceWidgetType.SAFE_TO_SPEND:
      return <SafeToSpendWidget onQuickPrompt={onQuickPrompt} />;
    case WorkspaceWidgetType.OBLIGATIONS_RADAR:
      return <ObligationsRadarWidget onQuickPrompt={onQuickPrompt} />;
    case WorkspaceWidgetType.LEAKAGE_WATCH:
      return <LeakageWatchWidget onQuickPrompt={onQuickPrompt} />;
    case WorkspaceWidgetType.BUDGET_PACE:
      return <BudgetPaceWidget onQuickPrompt={onQuickPrompt} />;
    case WorkspaceWidgetType.GOAL_TRACKER:
      return <GoalTrackerWidget onQuickPrompt={onQuickPrompt} />;
    case WorkspaceWidgetType.GIG_PIPELINE:
      return <GigPipelineWidget onQuickPrompt={onQuickPrompt} />;
    case WorkspaceWidgetType.CASH_WALLET:
      return <CashWalletWidget onQuickPrompt={onQuickPrompt} />;
    case WorkspaceWidgetType.ACCOUNT_BALANCES:
      return <AccountBalancesWidget />;
    case WorkspaceWidgetType.RECENT_JOURNAL:
      return <RecentJournalWidget />;
    case WorkspaceWidgetType.BRAIN_SIGNALS:
      return <LiveBrainTab />;
    case WorkspaceWidgetType.MEMORY_BANK:
      return <LiveMemoryTab />;
    case WorkspaceWidgetType.CUSTOM_CARD:
      return <CustomCardWidget configJson={widget.configJson} />;
    case WorkspaceWidgetType.AUTOMATION_RULES:
      return <AutomationRulesWidget onQuickPrompt={onQuickPrompt} />;
    case WorkspaceWidgetType.FX_WATCH:
      return <FxWatchWidget onQuickPrompt={onQuickPrompt} />;
  }
}
