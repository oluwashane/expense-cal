import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AccountType,
  EntryDirection,
  getCurrencyMeta,
  LifeBucket,
  normalizeCurrencyCode,
  ObligationCadence,
  ObligationStatus,
  parseMajorToMinor,
  TransactionProvenance,
  TransactionStatus,
} from '@expense-cal/shared';
import { Repository } from 'typeorm';
import { UserEntity } from '../../auth/entities/user.entity';
import { AccountsService } from '../accounts/accounts.service';
import { GoalsService } from '../goals/goals.service';
import { LedgerEntryEntity } from '../ledger/entities/ledger-entry.entity';
import { LedgerService } from '../ledger/ledger.service';
import { AnalyticsService } from './analytics.service';
import { CreateObligationDto, MarkObligationPaidDto } from './dto/analytics.dto';
import { RecurringObligationEntity } from './entities/recurring-obligation.entity';

export interface RecurringObligationView {
  id: string;
  name: string;
  amountMinor: string;
  currency: string;
  cadence: ObligationCadence;
  nextDueDate: string;
  lifeBucket: LifeBucket;
  expenseAccountId: string | null;
  fundingAccountId: string | null;
  status: ObligationStatus;
  lastPaidAt: string | null;
  daysUntilDue: number;
  isOverdue: boolean;
  isDueSoon: boolean;
}

export interface DailySpendPoint {
  date: string;
  spendMinor: string;
}

export type FinancialHealthLabel = 'THRIVING' | 'STABLE' | 'WATCH' | 'CRITICAL';

export interface SafeToSpendSummaryView {
  baseCurrency: string;
  liquidCashMinor: string;
  upcomingObligations30dMinor: string;
  goalReserve30dMinor: string;
  committedMinor: string;
  freeCashMinor: string;
  daysLeftInMonth: number;
  safeToSpendTodayMinor: string;
  avgDailyBurnMinor: string;
  runwayDays: number;
  healthScore: number;
  healthLabel: FinancialHealthLabel;
  dailySpendSeries: DailySpendPoint[];
  upcomingObligations: RecurringObligationView[];
}

function minorToMajorDecimal(minor: bigint, currency: string): string {
  const { minorUnits } = getCurrencyMeta(currency);
  if (minorUnits === 0) return minor.toString();
  const padded = minor.toString().padStart(minorUnits + 1, '0');
  return `${padded.slice(0, -minorUnits)}.${padded.slice(-minorUnits)}`;
}

function advanceDueDate(current: Date, cadence: ObligationCadence): Date {
  const next = new Date(current.getTime());
  switch (cadence) {
    case ObligationCadence.WEEKLY:
      next.setUTCDate(next.getUTCDate() + 7);
      return next;
    case ObligationCadence.MONTHLY:
      next.setUTCMonth(next.getUTCMonth() + 1);
      return next;
    case ObligationCadence.QUARTERLY:
      next.setUTCMonth(next.getUTCMonth() + 3);
      return next;
    case ObligationCadence.ANNUAL:
      next.setUTCFullYear(next.getUTCFullYear() + 1);
      return next;
  }
}

@Injectable()
export class ObligationsService {
  constructor(
    @InjectRepository(RecurringObligationEntity)
    private readonly obligationRepo: Repository<RecurringObligationEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    @InjectRepository(LedgerEntryEntity)
    private readonly entryRepo: Repository<LedgerEntryEntity>,
    private readonly accountsService: AccountsService,
    private readonly ledgerService: LedgerService,
    private readonly goalsService: GoalsService,
    private readonly analyticsService: AnalyticsService,
  ) {}

  private toView(entity: RecurringObligationEntity): RecurringObligationView {
    const nowMs = Date.now();
    const diffMs = entity.nextDueDate.getTime() - nowMs;
    const daysUntilDue = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
    return {
      id: entity.id,
      name: entity.name,
      amountMinor: entity.amountMinor,
      currency: entity.currency,
      cadence: entity.cadence,
      nextDueDate: entity.nextDueDate.toISOString(),
      lifeBucket: entity.lifeBucket,
      expenseAccountId: entity.expenseAccountId,
      fundingAccountId: entity.fundingAccountId,
      status: entity.status,
      lastPaidAt: entity.lastPaidAt ? entity.lastPaidAt.toISOString() : null,
      daysUntilDue,
      isOverdue: daysUntilDue < 0,
      isDueSoon: daysUntilDue >= 0 && daysUntilDue <= 7,
    };
  }

  async list(userId: string): Promise<RecurringObligationView[]> {
    const rows = await this.obligationRepo.find({
      where: { userId, status: ObligationStatus.ACTIVE },
      order: { nextDueDate: 'ASC' },
      take: 50,
    });
    return rows.map((row) => this.toView(row));
  }

  async create(userId: string, dto: CreateObligationDto): Promise<RecurringObligationView> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    const currency = normalizeCurrencyCode(dto.currency ?? user?.baseCurrency ?? 'NGN');
    const amountMinor = parseMajorToMinor(dto.amount, currency);
    if (amountMinor <= 0n) {
      throw new BadRequestException('Obligation amount must be strictly positive.');
    }

    const nextDueDate = dto.nextDueDate ? new Date(dto.nextDueDate) : new Date(Date.now() + 7 * 86_400_000);
    if (Number.isNaN(nextDueDate.getTime())) {
      throw new BadRequestException('Invalid nextDueDate.');
    }

    const entity = this.obligationRepo.create({
      userId,
      name: dto.name.trim(),
      amountMinor: amountMinor.toString(),
      currency,
      cadence: dto.cadence ?? ObligationCadence.MONTHLY,
      nextDueDate,
      lifeBucket: dto.lifeBucket ?? LifeBucket.FIXED_OBLIGATION,
      expenseAccountId: dto.expenseAccountId ?? null,
      fundingAccountId: dto.fundingAccountId ?? null,
      status: ObligationStatus.ACTIVE,
      lastPaidAt: null,
    });

    const saved = await this.obligationRepo.save(entity);
    return this.toView(saved);
  }

  async markPaid(
    userId: string,
    obligationId: string,
    dto: MarkObligationPaidDto = {},
  ): Promise<{ obligation: RecurringObligationView; transactionId: string }> {
    const entity = await this.obligationRepo.findOne({
      where: { id: obligationId, userId, status: ObligationStatus.ACTIVE },
    });
    if (!entity) {
      throw new NotFoundException('Active recurring obligation not found.');
    }

    const balances = await this.accountsService.getBalances(userId);
    const fundingAccountId =
      dto.fundingAccountId ??
      entity.fundingAccountId ??
      balances.find(
        (b) => (b.type === AccountType.BANK || b.type === AccountType.CASH_WALLET) && b.currency === entity.currency,
      )?.accountId ??
      balances.find((b) => b.type === AccountType.BANK || b.type === AccountType.CASH_WALLET)?.accountId;

    const expenseAccountId =
      dto.expenseAccountId ??
      entity.expenseAccountId ??
      balances.find(
        (b) => b.type === AccountType.EXPENSE_CATEGORY && b.lifeBucket === entity.lifeBucket,
      )?.accountId ??
      balances.find((b) => b.type === AccountType.EXPENSE_CATEGORY)?.accountId;

    if (!fundingAccountId || !expenseAccountId) {
      throw new BadRequestException(
        'Need at least one funding account (Bank/Cash) and one Expense Category account to post this bill payment.',
      );
    }

    const tx = await this.ledgerService.quickPostFlow(userId, {
      description: `Bill Payment: ${entity.name}`,
      debitAccountId: expenseAccountId,
      creditAccountId: fundingAccountId,
      amount: minorToMajorDecimal(BigInt(entity.amountMinor), entity.currency),
      lifeBucket: entity.lifeBucket,
    });

    entity.lastPaidAt = new Date();
    entity.nextDueDate = advanceDueDate(entity.nextDueDate, entity.cadence);
    entity.fundingAccountId = fundingAccountId;
    entity.expenseAccountId = expenseAccountId;
    const saved = await this.obligationRepo.save(entity);

    return { obligation: this.toView(saved), transactionId: tx.id };
  }

  async archive(userId: string, obligationId: string): Promise<{ success: true }> {
    const entity = await this.obligationRepo.findOne({
      where: { id: obligationId, userId },
    });
    if (!entity) {
      throw new NotFoundException('Recurring obligation not found.');
    }
    entity.status = ObligationStatus.ARCHIVED;
    await this.obligationRepo.save(entity);
    return { success: true };
  }

  async getSafeToSpendSummary(userId: string): Promise<SafeToSpendSummaryView> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const [balances, obligations, goals, leakage] = await Promise.all([
      this.accountsService.getBalances(userId),
      this.list(userId),
      this.goalsService.listWithProgress(userId),
      this.analyticsService.getLeakageSummary(userId, 30),
    ]);

    // 1. Liquid cash across BANK and CASH_WALLET in base currency
    let liquidCashMinor = 0n;
    for (const acc of balances) {
      if (acc.type === AccountType.BANK || acc.type === AccountType.CASH_WALLET) {
        const val = BigInt(acc.baseBalanceMinor);
        if (val > 0n) liquidCashMinor += val;
      }
    }

    // 2. Upcoming recurring obligations due within next 30 days (or overdue)
    let upcomingObligations30dMinor = 0n;
    for (const ob of obligations) {
      if (ob.daysUntilDue <= 30) {
        upcomingObligations30dMinor += BigInt(ob.amountMinor);
      }
    }

    // 3. Monthly goal reserve commitments
    let goalReserve30dMinor = 0n;
    for (const g of goals) {
      if (BigInt(g.remainingMinor) > 0n && g.requiredMonthlyMinor) {
        goalReserve30dMinor += BigInt(g.requiredMonthlyMinor);
      }
    }

    const committedMinor = upcomingObligations30dMinor + goalReserve30dMinor;
    const freeCashMinor = liquidCashMinor - committedMinor;

    const now = new Date();
    const lastDayOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
    const daysLeftInMonth = Math.max(1, lastDayOfMonth - now.getUTCDate() + 1);

    const safeToSpendTodayMinor = freeCashMinor > 0n ? freeCashMinor / BigInt(daysLeftInMonth) : 0n;

    const totalExpense30d = BigInt(leakage.totalExpenseMinor);
    const avgDailyBurnMinor = totalExpense30d / 30n;
    const runwayDays =
      avgDailyBurnMinor > 0n
        ? Math.min(999, Number(liquidCashMinor / avgDailyBurnMinor))
        : liquidCashMinor > 0n
          ? 999
          : 0;

    // 4. Deterministic Financial Health Score (0-100)
    let score = 0;
    if (runwayDays >= 90) score += 35;
    else if (runwayDays >= 30) score += 24;
    else if (runwayDays >= 14) score += 15;
    else if (runwayDays >= 7) score += 8;
    else if (liquidCashMinor > 0n) score += 4;

    if (leakage.leakageShareOfInflowPct <= 5) score += 25;
    else if (leakage.leakageShareOfInflowPct <= 12) score += 18;
    else if (leakage.leakageShareOfInflowPct <= 25) score += 10;
    else score += 3;

    if (liquidCashMinor >= upcomingObligations30dMinor) score += 20;
    else if (upcomingObligations30dMinor > 0n) {
      score += Math.round(Number((liquidCashMinor * 20n) / upcomingObligations30dMinor));
    }

    const totalInflow30d = BigInt(leakage.totalInflowMinor);
    if (totalInflow30d > totalExpense30d) score += 20;
    else if (goals.some((g) => BigInt(g.currentAmountMinor) > 0n)) score += 12;
    else if (liquidCashMinor > 0n) score += 6;

    const healthScore = Math.max(0, Math.min(100, score));
    const healthLabel: FinancialHealthLabel =
      healthScore >= 80
        ? 'THRIVING'
        : healthScore >= 60
          ? 'STABLE'
          : healthScore >= 40
            ? 'WATCH'
            : 'CRITICAL';

    // 5. 14-day deterministic daily spend series for sparkline
    const since14d = new Date(Date.now() - 13 * 24 * 60 * 60 * 1000);
    since14d.setUTCHours(0, 0, 0, 0);

    const recentExpenseEntries = await this.entryRepo
      .createQueryBuilder('entry')
      .innerJoinAndSelect('entry.transaction', 'tx')
      .innerJoinAndSelect('entry.account', 'acc')
      .where('tx.user_id = :userId', { userId })
      .andWhere('tx.status IN (:...statuses)', {
        statuses: [TransactionStatus.POSTED, TransactionStatus.RECONCILED],
      })
      .andWhere('tx.occurred_at >= :since', { since: since14d })
      .andWhere('acc.type = :expType', { expType: AccountType.EXPENSE_CATEGORY })
      .andWhere('entry.direction = :dir', { dir: EntryDirection.DEBIT })
      .getMany();

    const dayBuckets = new Map<string, bigint>();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      dayBuckets.set(d.toISOString().slice(0, 10), 0n);
    }

    for (const entry of recentExpenseEntries) {
      if (entry.transaction.provenance === TransactionProvenance.REVERSAL) continue;
      const key = entry.transaction.occurredAt.toISOString().slice(0, 10);
      if (dayBuckets.has(key)) {
        dayBuckets.set(key, (dayBuckets.get(key) ?? 0n) + BigInt(entry.baseAmountMinor));
      }
    }

    const dailySpendSeries: DailySpendPoint[] = Array.from(dayBuckets.entries()).map(
      ([date, spend]) => ({ date, spendMinor: spend.toString() }),
    );

    return {
      baseCurrency: user.baseCurrency,
      liquidCashMinor: liquidCashMinor.toString(),
      upcomingObligations30dMinor: upcomingObligations30dMinor.toString(),
      goalReserve30dMinor: goalReserve30dMinor.toString(),
      committedMinor: committedMinor.toString(),
      freeCashMinor: freeCashMinor.toString(),
      daysLeftInMonth,
      safeToSpendTodayMinor: safeToSpendTodayMinor.toString(),
      avgDailyBurnMinor: avgDailyBurnMinor.toString(),
      runwayDays,
      healthScore,
      healthLabel,
      dailySpendSeries,
      upcomingObligations: obligations.slice(0, 5),
    };
  }
}
