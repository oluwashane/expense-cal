import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { WorkspaceWidgetType } from '@expense-cal/shared';
import { Repository } from 'typeorm';
import { WorkspaceWidgetEntity } from './entities/workspace-widget.entity';

export interface AddWidgetInput {
  widgetType: WorkspaceWidgetType;
  title?: string;
  colSpan?: number;
  configJson?: Record<string, unknown>;
}

const DEFAULT_TITLES: Record<WorkspaceWidgetType, string> = {
  [WorkspaceWidgetType.NET_WORTH_HERO]: 'Net Worth & Liquid Cash',
  [WorkspaceWidgetType.SAFE_TO_SPEND]: 'Safe-to-Spend & Runway',
  [WorkspaceWidgetType.OBLIGATIONS_RADAR]: 'Recurring Bills & Subscriptions',
  [WorkspaceWidgetType.LEAKAGE_WATCH]: 'Leakage Intelligence Watch',
  [WorkspaceWidgetType.BUDGET_PACE]: 'Monthly Budget Pace',
  [WorkspaceWidgetType.GOAL_TRACKER]: 'Savings & Big Goals',
  [WorkspaceWidgetType.GIG_PIPELINE]: 'Gig & Freelance Pipeline',
  [WorkspaceWidgetType.CASH_WALLET]: 'Cash Wallet Reconciliation',
  [WorkspaceWidgetType.ACCOUNT_BALANCES]: 'Accounts & Balances',
  [WorkspaceWidgetType.RECENT_JOURNAL]: 'Recent Ledger Journal',
  [WorkspaceWidgetType.BRAIN_SIGNALS]: 'Finance Brain Signals',
  [WorkspaceWidgetType.MEMORY_BANK]: 'Learned Financial Memory',
  [WorkspaceWidgetType.CUSTOM_CARD]: 'Custom Plan Card',
  [WorkspaceWidgetType.AUTOMATION_RULES]: 'Autopilot Rules',
  [WorkspaceWidgetType.FX_WATCH]: 'FX Rates & Multi-Currency',
};

@Injectable()
export class WorkspaceLayoutService {
  constructor(
    @InjectRepository(WorkspaceWidgetEntity)
    private readonly widgetRepo: Repository<WorkspaceWidgetEntity>,
  ) {}

  async listWidgets(userId: string): Promise<WorkspaceWidgetEntity[]> {
    return this.widgetRepo.find({
      where: { userId, isActive: true },
      order: { position: 'ASC', createdAt: 'ASC' },
    });
  }

  async addWidget(userId: string, input: AddWidgetInput): Promise<WorkspaceWidgetEntity> {
    if (!Object.values(WorkspaceWidgetType).includes(input.widgetType)) {
      throw new BadRequestException(`Unsupported widgetType: "${String(input.widgetType)}"`);
    }

    if (input.widgetType !== WorkspaceWidgetType.CUSTOM_CARD) {
      const existing = await this.widgetRepo.findOne({
        where: { userId, widgetType: input.widgetType, isActive: true },
      });
      if (existing) {
        if (input.title?.trim()) {
          existing.title = input.title.trim().slice(0, 120);
        }
        if (input.colSpan === 1 || input.colSpan === 2) {
          existing.colSpan = input.colSpan;
        }
        if (input.configJson) {
          existing.configJson = input.configJson;
        }
        return this.widgetRepo.save(existing);
      }
    }

    const currentCount = await this.widgetRepo.count({ where: { userId, isActive: true } });
    const colSpan = input.colSpan === 2 ? 2 : 1;

    const widget = this.widgetRepo.create({
      userId,
      widgetType: input.widgetType,
      title: (input.title?.trim() || DEFAULT_TITLES[input.widgetType]).slice(0, 120),
      colSpan,
      position: currentCount,
      configJson: input.configJson ?? {},
      isActive: true,
    });
    return this.widgetRepo.save(widget);
  }

  async updateWidget(
    userId: string,
    widgetId: string,
    patch: { title?: string; colSpan?: number; position?: number; configJson?: Record<string, unknown> },
  ): Promise<WorkspaceWidgetEntity> {
    const widget = await this.widgetRepo.findOne({
      where: { id: widgetId, userId, isActive: true },
    });
    if (!widget) {
      throw new NotFoundException('Workspace widget not found.');
    }
    if (patch.title?.trim()) widget.title = patch.title.trim().slice(0, 120);
    if (patch.colSpan === 1 || patch.colSpan === 2) widget.colSpan = patch.colSpan;
    if (typeof patch.position === 'number' && Number.isFinite(patch.position)) {
      widget.position = Math.max(0, Math.floor(patch.position));
    }
    if (patch.configJson && typeof patch.configJson === 'object') {
      widget.configJson = patch.configJson;
    }
    return this.widgetRepo.save(widget);
  }

  async removeWidgetById(userId: string, widgetId: string): Promise<{ success: true }> {
    const widget = await this.widgetRepo.findOne({ where: { id: widgetId, userId, isActive: true } });
    if (!widget) {
      throw new NotFoundException('Workspace widget not found.');
    }
    widget.isActive = false;
    await this.widgetRepo.save(widget);
    return { success: true };
  }

  async removeWidgetByType(userId: string, widgetType: WorkspaceWidgetType): Promise<{ success: true }> {
    const res = await this.widgetRepo.update(
      { userId, widgetType, isActive: true },
      { isActive: false },
    );
    if (!res.affected) {
      throw new NotFoundException(`No active ${widgetType} widget is currently on the screen.`);
    }
    return { success: true };
  }

  async resetWorkspace(userId: string): Promise<{ success: true }> {
    await this.widgetRepo.update({ userId, isActive: true }, { isActive: false });
    return { success: true };
  }
}
