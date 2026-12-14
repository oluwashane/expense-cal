import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  EntryDirection,
  getCurrencyMeta,
  GigStatus,
  LifeBucket,
  normalizeCurrencyCode,
  parseMajorToMinor,
  TransactionProvenance,
} from '@expense-cal/shared';
import { Repository } from 'typeorm';
import { AutomationRuleEntity } from '../analytics/entities/automation-rule.entity';
import { LedgerService } from '../ledger/ledger.service';
import { CreateGigDto, MarkGigPaidDto } from './dto/gig.dto';
import { GigEntity } from './entities/gig.entity';

function minorToMajorDecimal(minor: bigint, currency: string): string {
  const { minorUnits } = getCurrencyMeta(currency);
  if (minorUnits === 0) {
    return minor.toString();
  }
  const padded = minor.toString().padStart(minorUnits + 1, '0');
  return `${padded.slice(0, -minorUnits)}.${padded.slice(-minorUnits)}`;
}

@Injectable()
export class GigsService {
  constructor(
    @InjectRepository(GigEntity)
    private readonly gigRepo: Repository<GigEntity>,
    private readonly ledgerService: LedgerService,
    @Optional()
    @InjectRepository(AutomationRuleEntity)
    private readonly automationRepo?: Repository<AutomationRuleEntity>,
  ) {}

  async list(userId: string): Promise<GigEntity[]> {
    return this.gigRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async create(userId: string, dto: CreateGigDto): Promise<GigEntity> {
    const currency = normalizeCurrencyCode(dto.currency);
    const expectedMinor = parseMajorToMinor(dto.expectedAmount, currency);
    if (expectedMinor <= 0n) {
      throw new BadRequestException('Expected gig amount must be strictly positive.');
    }

    const splitRules = dto.splitRules ?? [];
    const totalPct = splitRules.reduce((acc, r) => acc + r.percentage, 0);
    if (totalPct > 100) {
      throw new BadRequestException('Split rule percentages cannot exceed 100%.');
    }

    const gig = this.gigRepo.create({
      userId,
      clientName: dto.clientName.trim(),
      projectName: dto.projectName.trim(),
      expectedAmountMinor: expectedMinor.toString(),
      receivedAmountMinor: '0',
      currency,
      status: GigStatus.INVOICED,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      paidAt: null,
      splitRules,
    });
    return this.gigRepo.save(gig);
  }

  /**
   * Marks a gig PAID and posts a single balanced multi-leg double-entry transaction
   * applying any configured auto-split percentages (Rent, Investments, Car Fund)
   * with the remainder routed to destinationAccountId.
   */
  async markPaid(userId: string, gigId: string, dto: MarkGigPaidDto) {
    const gig = await this.gigRepo.findOne({ where: { id: gigId, userId } });
    if (!gig) {
      throw new NotFoundException('Gig not found.');
    }
    if (gig.status === GigStatus.PAID) {
      throw new ConflictException('Gig has already been marked as PAID.');
    }

    const totalMinor = BigInt(gig.expectedAmountMinor);
    const entries: Array<{
      accountId: string;
      direction: EntryDirection;
      amount: string;
      fxRateOverride?: string;
      lifeBucket?: LifeBucket;
      memo?: string;
    }> = [];

    let allocatedMinor = 0n;
    let totalAllocatedPct = 0;
    const routedTargetIds = new Set<string>();

    for (const rule of gig.splitRules ?? []) {
      const shareMinor = (totalMinor * BigInt(Math.round(rule.percentage * 100))) / 10000n;
      if (shareMinor > 0n) {
        allocatedMinor += shareMinor;
        totalAllocatedPct += rule.percentage;
        routedTargetIds.add(rule.targetAccountId);
        entries.push({
          accountId: rule.targetAccountId,
          direction: EntryDirection.DEBIT,
          amount: minorToMajorDecimal(shareMinor, gig.currency),
          fxRateOverride: dto.fxRateOverride,
          lifeBucket: LifeBucket.GOAL_FUND,
          memo: `Auto-split ${rule.percentage}% -> ${rule.label}`,
        });
      }
    }

    // Live Autonomous Money-Routing Engine: evaluate active ON_GIG_PAID automation rules
    const triggeredRules: AutomationRuleEntity[] = [];
    if (this.automationRepo) {
      const activeRules = await this.automationRepo.find({
        where: {
          userId,
          isActive: true,
          triggerType: 'ON_GIG_PAID',
          actionType: 'ROUTE_PERCENT_TO_ACCOUNT',
        },
      });

      for (const autoRule of activeRules) {
        const cfg = autoRule.configJson ?? {};
        const targetAccountId = typeof cfg.targetAccountId === 'string' ? cfg.targetAccountId : '';
        const pct = Number(cfg.percentage ?? 0);
        if (
          !targetAccountId ||
          !Number.isFinite(pct) ||
          pct <= 0 ||
          routedTargetIds.has(targetAccountId) ||
          totalAllocatedPct + pct > 100
        ) {
          continue;
        }
        const shareMinor = (totalMinor * BigInt(Math.round(pct * 100))) / 10000n;
        if (shareMinor > 0n && allocatedMinor + shareMinor <= totalMinor) {
          allocatedMinor += shareMinor;
          totalAllocatedPct += pct;
          routedTargetIds.add(targetAccountId);
          triggeredRules.push(autoRule);
          entries.push({
            accountId: targetAccountId,
            direction: EntryDirection.DEBIT,
            amount: minorToMajorDecimal(shareMinor, gig.currency),
            fxRateOverride: dto.fxRateOverride,
            lifeBucket: LifeBucket.GOAL_FUND,
            memo: `Automation "${autoRule.name}" (${pct}%)`,
          });
        }
      }
    }

    const remainderMinor = totalMinor - allocatedMinor;
    if (remainderMinor > 0n) {
      entries.push({
        accountId: dto.destinationAccountId,
        direction: EntryDirection.DEBIT,
        amount: minorToMajorDecimal(remainderMinor, gig.currency),
        fxRateOverride: dto.fxRateOverride,
        lifeBucket: LifeBucket.INCOME,
        memo: 'Spendable / Operating share',
      });
    }

    entries.push({
      accountId: dto.incomeAccountId,
      direction: EntryDirection.CREDIT,
      amount: minorToMajorDecimal(totalMinor, gig.currency),
      fxRateOverride: dto.fxRateOverride,
      lifeBucket: LifeBucket.INCOME,
      memo: `Gig payout from ${gig.clientName}`,
    });

    const ledgerTx = await this.ledgerService.postTransaction(userId, {
      description: `Gig Payout: ${gig.clientName} — ${gig.projectName}`,
      idempotencyKey: `gig-paid:${gig.id}`,
      provenance: TransactionProvenance.MANUAL,
      metadata: {
        gigId: gig.id,
        clientName: gig.clientName,
        triggeredAutomationRuleIds: triggeredRules.map((r) => r.id),
      },
      entries,
    });

    if (this.automationRepo && triggeredRules.length > 0) {
      const now = new Date();
      for (const r of triggeredRules) {
        r.lastTriggeredAt = now;
      }
      await this.automationRepo.save(triggeredRules);
    }

    gig.status = GigStatus.PAID;
    gig.receivedAmountMinor = totalMinor.toString();
    gig.paidAt = new Date();
    const updatedGig = await this.gigRepo.save(gig);

    return {
      gig: updatedGig,
      transaction: ledgerTx,
      triggeredAutomationRules: triggeredRules.map((r) => ({ id: r.id, name: r.name })),
    };
  }

  async update(
    userId: string,
    gigId: string,
    patch: { clientName?: string; projectName?: string; expectedAmount?: string; status?: GigStatus },
  ): Promise<GigEntity> {
    const gig = await this.gigRepo.findOne({ where: { id: gigId, userId } });
    if (!gig) {
      throw new NotFoundException('Gig not found.');
    }
    if (patch.clientName?.trim()) gig.clientName = patch.clientName.trim();
    if (patch.projectName?.trim()) gig.projectName = patch.projectName.trim();
    if (patch.expectedAmount) {
      const minor = parseMajorToMinor(patch.expectedAmount, gig.currency);
      if (minor <= 0n) throw new BadRequestException('Expected amount must be positive.');
      gig.expectedAmountMinor = minor.toString();
    }
    if (patch.status) gig.status = patch.status;
    return this.gigRepo.save(gig);
  }

  async delete(userId: string, gigId: string): Promise<{ success: true }> {
    const gig = await this.gigRepo.findOne({ where: { id: gigId, userId } });
    if (!gig) {
      throw new NotFoundException('Gig not found.');
    }
    await this.gigRepo.remove(gig);
    return { success: true };
  }

  async clearAll(userId: string): Promise<number> {
    const res = await this.gigRepo.delete({ userId });
    return res.affected ?? 0;
  }
}
