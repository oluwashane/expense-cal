import { ConflictException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AccountType,
  BrainSignalSeverity,
  BrainSignalStatus,
  BrainSignalType,
  BudgetAlertState,
  formatMinorUnits,
  LifeBucket,
  MemoryCategory,
} from '@expense-cal/shared';
import { Repository } from 'typeorm';
import { AccountsService } from '../accounts/accounts.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { AiMemoryEntity } from '../analytics/entities/ai-memory.entity';
import { ObligationsService } from '../analytics/obligations.service';
import { OperatorService } from '../analytics/operator.service';
import { BudgetsService } from '../budgets/budgets.service';
import { BrainCriticService, CandidateBrainSignal } from './brain-critic.service';
import { BrainProfileEntity } from './entities/brain-profile.entity';
import { BrainSignalEntity } from './entities/brain-signal.entity';

@Injectable()
export class FinanceBrainService {
  constructor(
    @InjectRepository(BrainProfileEntity)
    private readonly profileRepo: Repository<BrainProfileEntity>,
    @InjectRepository(BrainSignalEntity)
    private readonly signalRepo: Repository<BrainSignalEntity>,
    @InjectRepository(AiMemoryEntity)
    private readonly memoryRepo: Repository<AiMemoryEntity>,
    private readonly accountsService: AccountsService,
    private readonly budgetsService: BudgetsService,
    private readonly analyticsService: AnalyticsService,
    private readonly operatorService: OperatorService,
    private readonly critic: BrainCriticService,
    @Optional()
    private readonly obligationsService?: ObligationsService,
  ) {}

  async getState(userId: string) {
    let profile = await this.profileRepo.findOne({ where: { userId } });
    if (!profile) {
      profile = await this.synthesize(userId);
    }
    const signals = await this.signalRepo.find({
      where: { userId, status: BrainSignalStatus.ACTIVE },
      order: { createdAt: 'DESC' },
      take: 20,
    });
    return { profile, signals };
  }

  /**
   * Cognitive Synthesis Cycle:
   * 1. Computes quantitative behavioral baselines directly from PostgreSQL.
   * 2. Generates candidate proactive signals.
   * 3. Passes every candidate through the independent BrainCriticService.
   * 4. Deduplicates and persists Critic-verified signals.
   */
  async synthesize(userId: string): Promise<BrainProfileEntity> {
    const [balances, budgets, leakage] = await Promise.all([
      this.accountsService.getBalances(userId),
      this.budgetsService.listWithActuals(userId),
      this.analyticsService.getLeakageSummary(userId, 30),
    ]);

    const validAccountIds = new Set(balances.map((b) => b.accountId));
    const totalExpense = BigInt(leakage.totalExpenseMinor);
    const baselineDailyBurn = totalExpense / 30n;

    let profile = await this.profileRepo.findOne({ where: { userId } });
    if (!profile) {
      profile = this.profileRepo.create({ userId });
    }
    profile.baselineDailyBurnMinor = baselineDailyBurn.toString();
    profile.averageInflowMinor = leakage.totalInflowMinor;
    profile.postGigSpikePct = leakage.postGigSpendSpikePct;
    profile.lastSynthesizedAt = new Date();
    profile = await this.profileRepo.save(profile);

    const candidates: CandidateBrainSignal[] = [];

    // Trigger 1: Cash Wallet holds unspent cash -> prompt reconciliation check
    const cashAcc = balances.find((b) => b.type === AccountType.CASH_WALLET);
    const leakAcc = balances.find((b) => b.lifeBucket === LifeBucket.LEAKAGE_IMPULSE);
    if (cashAcc && BigInt(cashAcc.nativeBalanceMinor) > 0n) {
      candidates.push({
        signalType: BrainSignalType.CASH_RECONCILE_DUE,
        severity: BrainSignalSeverity.INFO,
        title: `Cash Wallet holds ${formatMinorUnits(cashAcc.nativeBalanceMinor, cashAcc.currency)}`,
        explanation:
          'Verify your physical pocket cash so small cash spends never vanish as untracked leakage.',
        evidence: [
          `Cash Wallet Ledger Balance: ${formatMinorUnits(cashAcc.nativeBalanceMinor, cashAcc.currency)}`,
        ],
        suggestedActions: [],
        dedupeKey: `cash-check:${cashAcc.nativeBalanceMinor}`,
      });
    }

    // Trigger 2: Budget pace risk (>= 75% used)
    for (const b of budgets) {
      if (b.alertState !== BudgetAlertState.ON_TRACK) {
        candidates.push({
          signalType: BrainSignalType.BUDGET_PACE_RISK,
          severity:
            b.alertState === BudgetAlertState.BREACHED_100
              ? BrainSignalSeverity.CRITICAL
              : BrainSignalSeverity.WARNING,
          title: `${b.name} is at ${b.percentUsed.toFixed(1)}% of monthly cap`,
          explanation: `At your current pace, this envelope projects to ${formatMinorUnits(b.projectedPeriodEndMinor, b.currency)} by month-end.`,
          evidence: [
            `Spent: ${formatMinorUnits(b.spentMinor, b.currency)} / ${formatMinorUnits(b.limitMinor, b.currency)}`,
            `Projected Month-End: ${formatMinorUnits(b.projectedPeriodEndMinor, b.currency)}`,
          ],
          suggestedActions: [],
          dedupeKey: `budget-pace:${b.id}:${b.alertState}`,
        });
      }
    }

    // Trigger 3: Post-gig spending spike (>15% above baseline)
    if (leakage.postGigSpendSpikePct > 15) {
      candidates.push({
        signalType: BrainSignalType.POST_GIG_SPIKE,
        severity: BrainSignalSeverity.WARNING,
        title: `Post-gig spend spiked +${leakage.postGigSpendSpikePct.toFixed(1)}% above baseline`,
        explanation:
          'Your daily spending jumps in the 7 days following gig payouts. Setting a strict Leakage/Impulse cap protects your Rent and Car funds.',
        evidence: [
          `Post-Gig 7d Spike: +${leakage.postGigSpendSpikePct.toFixed(1)}%`,
          `Baseline Daily Burn: ${formatMinorUnits(baselineDailyBurn, leakage.baseCurrency)}`,
        ],
        suggestedActions: leakAcc
          ? [
              {
                tool: 'createBudget',
                summary: `Create ${leakage.baseCurrency} 40,000.00 Leakage/Impulse monthly guardrail`,
                args: {
                  name: 'Post-Gig Impulse Guardrail',
                  lifeBucket: LifeBucket.LEAKAGE_IMPULSE,
                  limitAmount: '40000.00',
                  currency: leakage.baseCurrency,
                  rolloverEnabled: false,
                },
              },
            ]
          : [],
        dedupeKey: `post-gig-spike:${Math.round(leakage.postGigSpendSpikePct)}`,
      });
    }

    // Trigger 4: Goal acceleration from 50% leakage reduction
    for (const g of leakage.goalOpportunityCosts) {
      if (g.monthsSavedAt50PctCut > 0) {
        candidates.push({
          signalType: BrainSignalType.GOAL_ACCELERATION,
          severity: BrainSignalSeverity.INFO,
          title: `Accelerate "${g.goalName}" by ${g.monthsSavedAt50PctCut} month(s)`,
          explanation: `Cutting detected leakage by 50% frees ${formatMinorUnits(g.monthlyLeakCut50Minor, leakage.baseCurrency)}/month toward "${g.goalName}".`,
          evidence: [
            `30d Flagged Leakage: ${formatMinorUnits(leakage.totalLeakageMinor, leakage.baseCurrency)}`,
            `Potential Monthly Savings (50% cut): ${formatMinorUnits(g.monthlyLeakCut50Minor, leakage.baseCurrency)}`,
          ],
          suggestedActions: [],
          dedupeKey: `goal-accel:${g.goalId}:${g.monthsSavedAt50PctCut}`,
        });
      }
    }

    // Trigger 5: Upcoming or overdue recurring obligations (within 7 days)
    if (this.obligationsService) {
      const obligations = await this.obligationsService.list(userId);
      for (const ob of obligations) {
        if (ob.isOverdue || ob.isDueSoon) {
          candidates.push({
            signalType: BrainSignalType.UPCOMING_OBLIGATION_DUE,
            severity: ob.isOverdue
              ? BrainSignalSeverity.CRITICAL
              : ob.daysUntilDue <= 2
                ? BrainSignalSeverity.WARNING
                : BrainSignalSeverity.INFO,
            title: ob.isOverdue
              ? `${ob.name} is overdue by ${Math.abs(ob.daysUntilDue)} day(s)`
              : `${ob.name} due in ${ob.daysUntilDue} day(s) (${formatMinorUnits(ob.amountMinor, ob.currency)})`,
            explanation:
              'Marking recurring obligations paid on time keeps your Safe-to-Spend Today and Cashflow Runway accurate.',
            evidence: [
              `Amount: ${formatMinorUnits(ob.amountMinor, ob.currency)} (${ob.cadence})`,
              `Next Due: ${ob.nextDueDate.slice(0, 10)}`,
            ],
            suggestedActions: [
              {
                tool: 'markObligationPaid',
                summary: `Record ${formatMinorUnits(ob.amountMinor, ob.currency)} payment for ${ob.name}`,
                args: { obligationId: ob.id },
              },
            ],
            dedupeKey: `obligation-due:${ob.id}:${ob.nextDueDate.slice(0, 10)}`,
          });
        }
      }
    }

    // Pass every candidate through independent Critic Gate and deduplicate
    for (const candidate of candidates) {
      const verdict = this.critic.verifySignal(candidate, validAccountIds);
      if (!verdict.approved) {
        continue;
      }

      const existing = await this.signalRepo.findOne({
        where: {
          userId,
          dedupeKey: candidate.dedupeKey,
          status: BrainSignalStatus.ACTIVE,
        },
      });
      if (existing) {
        continue;
      }

      await this.signalRepo.save(
        this.signalRepo.create({
          userId,
          signalType: candidate.signalType,
          severity: candidate.severity,
          title: candidate.title,
          explanation: candidate.explanation,
          evidenceJson: candidate.evidence,
          suggestedActionsJson: verdict.verifiedActions,
          criticVerified: true,
          status: BrainSignalStatus.ACTIVE,
          dedupeKey: candidate.dedupeKey,
          resolvedAt: null,
        }),
      );
    }

    return profile;
  }

  async acceptSignal(userId: string, signalId: string) {
    const signal = await this.signalRepo.findOne({ where: { id: signalId, userId } });
    if (!signal) {
      throw new NotFoundException('Brain signal not found.');
    }
    if (signal.status !== BrainSignalStatus.ACTIVE) {
      throw new ConflictException(`Signal is already ${signal.status}.`);
    }

    const receipts =
      signal.suggestedActionsJson.length > 0
        ? await this.operatorService.executeActions(userId, signal.suggestedActionsJson)
        : [];

    signal.status = BrainSignalStatus.ACCEPTED;
    signal.resolvedAt = new Date();
    await this.signalRepo.save(signal);

    await this.profileRepo.increment({ userId }, 'signalsAccepted', 1);
    await this.memoryRepo.save(
      this.memoryRepo.create({
        userId,
        category: MemoryCategory.PREFERENCE,
        fact: `User accepted Brain recommendation: "${signal.title}".`,
        confidence: 0.95,
        sourceMessageId: null,
        isActive: true,
      }),
    );

    return { signal, receipts };
  }

  async dismissSignal(userId: string, signalId: string) {
    const signal = await this.signalRepo.findOne({ where: { id: signalId, userId } });
    if (!signal) {
      throw new NotFoundException('Brain signal not found.');
    }
    if (signal.status !== BrainSignalStatus.ACTIVE) {
      throw new ConflictException(`Signal is already ${signal.status}.`);
    }

    signal.status = BrainSignalStatus.DISMISSED;
    signal.resolvedAt = new Date();
    await this.signalRepo.save(signal);

    await this.profileRepo.increment({ userId }, 'signalsDismissed', 1);
    await this.memoryRepo.save(
      this.memoryRepo.create({
        userId,
        category: MemoryCategory.PREFERENCE,
        fact: `User dismissed Brain alert "${signal.title}" (${signal.signalType}).`,
        confidence: 0.9,
        sourceMessageId: null,
        isActive: true,
      }),
    );

    return { signal };
  }
}
