import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AccountType,
  EntryDirection,
  formatMinorUnits,
  GigStatus,
  LifeBucket,
  TransactionProvenance,
  TransactionStatus,
} from '@expense-cal/shared';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { UserEntity } from '../../auth/entities/user.entity';
import { GigEntity } from '../gigs/entities/gig.entity';
import { GoalsService } from '../goals/goals.service';
import { LedgerEntryEntity } from '../ledger/entities/ledger-entry.entity';
import { LeakageReportEntity } from './entities/leakage-report.entity';

export interface GoalOpportunityCost {
  goalId: string;
  goalName: string;
  remainingMinor: string;
  monthlyLeakCut50Minor: string;
  monthsSavedAt50PctCut: number;
}

export interface LeakageSummaryView {
  baseCurrency: string;
  periodDays: number;
  totalInflowMinor: string;
  totalExpenseMinor: string;
  totalLeakageMinor: string;
  untrackedCashGapMinor: string;
  microSpendCount: number;
  microSpendTotalMinor: string;
  leakageShareOfInflowPct: number;
  postGigSpendSpikePct: number;
  goalOpportunityCosts: GoalOpportunityCost[];
}

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    @InjectRepository(LedgerEntryEntity)
    private readonly entryRepo: Repository<LedgerEntryEntity>,
    @InjectRepository(GigEntity)
    private readonly gigRepo: Repository<GigEntity>,
    @InjectRepository(LeakageReportEntity)
    private readonly reportRepo: Repository<LeakageReportEntity>,
    private readonly goalsService: GoalsService,
  ) {}

  async getLeakageSummary(userId: string, periodDays = 30): Promise<LeakageSummaryView> {
    const safeDays = Math.min(Math.max(periodDays, 7), 365);
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const since = new Date(Date.now() - safeDays * 24 * 60 * 60 * 1000);

    const entries = await this.entryRepo
      .createQueryBuilder('entry')
      .innerJoinAndSelect('entry.transaction', 'tx')
      .innerJoinAndSelect('entry.account', 'acc')
      .where('tx.user_id = :userId', { userId })
      .andWhere('tx.status IN (:...statuses)', {
        statuses: [TransactionStatus.POSTED, TransactionStatus.RECONCILED],
      })
      .andWhere('tx.occurred_at >= :since', { since })
      .getMany();

    let totalInflowMinor = 0n;
    let totalExpenseMinor = 0n;
    let totalLeakageMinor = 0n;
    let untrackedCashGapMinor = 0n;
    let microSpendCount = 0;
    let microSpendTotalMinor = 0n;

    // Micro-spend threshold in base currency minor units (~20,000 NGN or equivalent 2,000,000 minor)
    const microThresholdMinor = user.baseCurrency === 'NGN' ? 2_000_000n : 2_500n;

    const expenseEvents: Array<{ occurredAt: number; amountMinor: bigint }> = [];

    for (const entry of entries) {
      if (entry.transaction.provenance === TransactionProvenance.REVERSAL) {
        continue;
      }
      const baseAmt = BigInt(entry.baseAmountMinor);
      if (
        entry.account.type === AccountType.INCOME_SOURCE &&
        entry.direction === EntryDirection.CREDIT
      ) {
        totalInflowMinor += baseAmt;
      }

      if (
        entry.account.type === AccountType.EXPENSE_CATEGORY &&
        entry.direction === EntryDirection.DEBIT
      ) {
        totalExpenseMinor += baseAmt;
        expenseEvents.push({
          occurredAt: entry.transaction.occurredAt.getTime(),
          amountMinor: baseAmt,
        });

        const isLeakBucket =
          entry.lifeBucket === LifeBucket.LEAKAGE_IMPULSE ||
          entry.account.lifeBucket === LifeBucket.LEAKAGE_IMPULSE;
        const isCashReconcile =
          entry.transaction.provenance === TransactionProvenance.RECONCILIATION;

        if (isCashReconcile) {
          untrackedCashGapMinor += baseAmt;
        }
        if (isLeakBucket || isCashReconcile) {
          totalLeakageMinor += baseAmt;
        }
        if (baseAmt <= microThresholdMinor) {
          microSpendCount += 1;
          microSpendTotalMinor += baseAmt;
        }
      }
    }

    const leakageShareOfInflowPct =
      totalInflowMinor > 0n
        ? Number((totalLeakageMinor * 10000n) / totalInflowMinor) / 100
        : 0;

    // Post-gig 7-day spending spike calculation
    const paidGigs = await this.gigRepo.find({
      where: { userId, status: GigStatus.PAID, paidAt: MoreThanOrEqual(since) },
    });

    let postGigSpendSpikePct = 0;
    if (paidGigs.length > 0 && expenseEvents.length > 0) {
      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
      let postGigSpend = 0n;
      let baselineSpend = 0n;
      for (const ev of expenseEvents) {
        const insidePostGig = paidGigs.some(
          (g) => g.paidAt && ev.occurredAt >= g.paidAt.getTime() && ev.occurredAt <= g.paidAt.getTime() + sevenDaysMs,
        );
        if (insidePostGig) {
          postGigSpend += ev.amountMinor;
        } else {
          baselineSpend += ev.amountMinor;
        }
      }
      const postGigDays = BigInt(Math.min(safeDays, paidGigs.length * 7));
      const baselineDays = BigInt(Math.max(1, safeDays - Number(postGigDays)));
      const postDaily = postGigDays > 0n ? postGigSpend / postGigDays : 0n;
      const baseDaily = baselineSpend / baselineDays;
      if (baseDaily > 0n) {
        postGigSpendSpikePct = Number(((postDaily - baseDaily) * 10000n) / baseDaily) / 100;
      }
    }

    // Goal opportunity-cost simulation (50% leakage reduction normalized to 30 days)
    const monthlyLeakageMinor = (totalLeakageMinor * 30n) / BigInt(safeDays);
    const monthlyLeakCut50Minor = monthlyLeakageMinor / 2n;
    const goals = await this.goalsService.listWithProgress(userId);

    const goalOpportunityCosts: GoalOpportunityCost[] = goals.map((goal) => {
      const remaining = BigInt(goal.remainingMinor);
      const reqMonthly = goal.requiredMonthlyMinor ? BigInt(goal.requiredMonthlyMinor) : 0n;
      let monthsSaved = 0;

      if (remaining > 0n && monthlyLeakCut50Minor > 0n) {
        if (reqMonthly > 0n) {
          const currentMonths = Number((remaining + reqMonthly - 1n) / reqMonthly);
          const boostedMonthly = reqMonthly + monthlyLeakCut50Minor;
          const boostedMonths = Number((remaining + boostedMonthly - 1n) / boostedMonthly);
          monthsSaved = Math.max(0, currentMonths - boostedMonths);
        } else {
          // Estimate months accelerated relative to 12-month baseline
          const impliedMonthly = remaining / 12n || 1n;
          const boosted = impliedMonthly + monthlyLeakCut50Minor;
          monthsSaved = Math.max(0, 12 - Number((remaining + boosted - 1n) / boosted));
        }
      }

      return {
        goalId: goal.id,
        goalName: goal.name,
        remainingMinor: remaining.toString(),
        monthlyLeakCut50Minor: monthlyLeakCut50Minor.toString(),
        monthsSavedAt50PctCut: monthsSaved,
      };
    });

    return {
      baseCurrency: user.baseCurrency,
      periodDays: safeDays,
      totalInflowMinor: totalInflowMinor.toString(),
      totalExpenseMinor: totalExpenseMinor.toString(),
      totalLeakageMinor: totalLeakageMinor.toString(),
      untrackedCashGapMinor: untrackedCashGapMinor.toString(),
      microSpendCount,
      microSpendTotalMinor: microSpendTotalMinor.toString(),
      leakageShareOfInflowPct,
      postGigSpendSpikePct,
      goalOpportunityCosts,
    };
  }

  async generateAuditReport(userId: string, periodDays = 30): Promise<LeakageReportEntity> {
    const metrics = await this.getLeakageSummary(userId, periodDays);
    const findings: string[] = [];

    if (BigInt(metrics.totalLeakageMinor) > 0n) {
      findings.push(
        `Detected ${formatMinorUnits(metrics.totalLeakageMinor, metrics.baseCurrency)} in flagged/untracked leakage over the last ${metrics.periodDays} days (${metrics.leakageShareOfInflowPct}% of inflow).`,
      );
    } else {
      findings.push(
        `Zero flagged leakage transactions recorded in the last ${metrics.periodDays} days.`,
      );
    }

    if (BigInt(metrics.untrackedCashGapMinor) > 0n) {
      findings.push(
        `Cash wallet reconciliations uncovered ${formatMinorUnits(metrics.untrackedCashGapMinor, metrics.baseCurrency)} in untracked pocket cash.`,
      );
    }

    if (metrics.microSpendCount >= 3) {
      findings.push(
        `${metrics.microSpendCount} small micro-transactions accumulated to ${formatMinorUnits(metrics.microSpendTotalMinor, metrics.baseCurrency)}.`,
      );
    }

    if (metrics.postGigSpendSpikePct > 15) {
      findings.push(
        `Post-gig spending jumped ${metrics.postGigSpendSpikePct.toFixed(1)}% above your baseline daily spend in the 7 days after payouts.`,
      );
    }

    for (const g of metrics.goalOpportunityCosts) {
      if (g.monthsSavedAt50PctCut > 0) {
        findings.push(
          `Cutting leakage by 50% saves ${formatMinorUnits(g.monthlyLeakCut50Minor, metrics.baseCurrency)}/mo and moves "${g.goalName}" forward by ~${g.monthsSavedAt50PctCut} month(s).`,
        );
      }
    }

    const summary = `Deterministic ${metrics.periodDays}-day leakage audit: ${formatMinorUnits(metrics.totalExpenseMinor, metrics.baseCurrency)} total spend against ${formatMinorUnits(metrics.totalInflowMinor, metrics.baseCurrency)} inflow.`;

    const report = this.reportRepo.create({
      userId,
      periodDays: metrics.periodDays,
      summary,
      metricsJson: metrics as unknown as Record<string, unknown>,
      findingsJson: findings,
      provider: 'deterministic-ledger',
    });
    return this.reportRepo.save(report);
  }

  async listReports(userId: string): Promise<LeakageReportEntity[]> {
    return this.reportRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 10,
    });
  }
}
