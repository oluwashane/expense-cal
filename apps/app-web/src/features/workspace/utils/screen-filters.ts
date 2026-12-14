import { WorkspaceWidgetType } from '@expense-cal/shared';

export type ScreenFilter = 'ALL' | 'OVERVIEW' | 'CASHFLOW' | 'PLANS' | 'BRAIN';

export const SCREEN_FILTER_MAP: Record<Exclude<ScreenFilter, 'ALL'>, WorkspaceWidgetType[]> = {
  OVERVIEW: [
    WorkspaceWidgetType.SAFE_TO_SPEND,
    WorkspaceWidgetType.NET_WORTH_HERO,
    WorkspaceWidgetType.ACCOUNT_BALANCES,
    WorkspaceWidgetType.FX_WATCH,
  ],
  CASHFLOW: [
    WorkspaceWidgetType.OBLIGATIONS_RADAR,
    WorkspaceWidgetType.LEAKAGE_WATCH,
    WorkspaceWidgetType.CASH_WALLET,
    WorkspaceWidgetType.GIG_PIPELINE,
    WorkspaceWidgetType.RECENT_JOURNAL,
  ],
  PLANS: [
    WorkspaceWidgetType.GOAL_TRACKER,
    WorkspaceWidgetType.BUDGET_PACE,
    WorkspaceWidgetType.CUSTOM_CARD,
  ],
  BRAIN: [
    WorkspaceWidgetType.BRAIN_SIGNALS,
    WorkspaceWidgetType.MEMORY_BANK,
    WorkspaceWidgetType.AUTOMATION_RULES,
  ],
};

export const SCREEN_FILTER_TABS: Array<{ id: ScreenFilter; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'OVERVIEW', label: 'Overview' },
  { id: 'CASHFLOW', label: 'Cashflow' },
  { id: 'PLANS', label: 'Goals & Plans' },
  { id: 'BRAIN', label: 'AI Brain' },
];
