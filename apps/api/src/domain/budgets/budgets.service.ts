import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AccountType,
  BudgetAlertState,
  BudgetPeriod,
  EntryDirection,
  LifeBucket,
  normalizeCurrencyCode,
  parseMajorToMinor,
  TransactionStatus,
} from '@expense-cal/shared';
import { Repository } from 'typeorm';
import { AccountEntity } from '../accounts/entities/account.entity';
import { LedgerEntryEntity } from '../ledger/entities/ledger-entry.entity';
import { CreateBudgetDto } from './dto/budget.dto';
import { BudgetEntity } from './entities/budget.entity';

export interface BudgetStatusView {
  id: string;
  name: string;
  lifeBucket: LifeBucket | null;
  accountId: string | null;
  period: BudgetPeriod;
  currency: string;
  rolloverEnabled: boolean;
  limitMinor: string;
  spentMinor: string;
  remainingMinor: string;
  percentUsed: number;
  projectedPeriodEndMinor: string;
  alertState: BudgetAlertState;
}

@Injectable()
export class BudgetsService {
  constructor(
    @InjectRepository(BudgetEntity)
    private readonly budgetRepo: Repository<BudgetEntity>,
    @InjectRepository(AccountEntity)
    private readonly accountRepo: Repository<AccountEntity>,
    @InjectRepository(LedgerEntryEntity)
    private readonly entryRepo: Repository<LedgerEntryEntity>,
  ) {}

  async create(userId: string, dto: CreateBudgetDto): Promise<BudgetEntity> {
    if (!dto.lifeBucket && !dto.accountId) {
      throw new BadRequestException('Provide either a lifeBucket or an expense accountId.');
    }

    if (dto.accountId) {
      const account = await this.accountRepo.findOne({
        where: { id: dto.accountId, userId, isArchived: false },
      });
      if (!account) {
        throw new NotFoundException('Referenced expense account not found.');
      }
    }

    const currency = normalizeCurrencyCode(dto.currency);
    const limitMinor = parseMajorToMinor(dto.limitAmount, currency);
    if (limitMinor <= 0n) {
      throw new BadRequestException('Budget limit must be strictly positive.');
    }

    const entity = this.budgetRepo.create({
      userId,
      name: dto.name.trim(),
      lifeBucket: dto.lifeBucket ?? null,
      accountId: dto.accountId ?? null,
      period: dto.period ?? BudgetPeriod.MONTHLY,
      limitMinor: limitMinor.toString(),
      currency,
      rolloverEnabled: dto.rolloverEnabled ?? false,
      isActive: true,
    });
    return this.budgetRepo.save(entity);
  }

  async deactivate(userId: string, budgetId: string): Promise<{ success: true }> {
    const budget = await this.budgetRepo.findOne({ where: { id: budgetId, userId } });
    if (!budget) {
      throw new NotFoundException('Budget not found.');
    }
    budget.isActive = false;
    await this.budgetRepo.save(budget);
    return { success: true };
  }

  async clearAll(userId: string): Promise<number> {
    const res = await this.budgetRepo.update({ userId, isActive: true }, { isActive: false });
    return res.affected ?? 0;
  }

  async update(
    userId: string,
    budgetId: string,
    patch: { name?: string; limitAmount?: string },
  ): Promise<BudgetEntity> {
    const budget = await this.budgetRepo.findOne({ where: { id: budgetId, userId, isActive: true } });
    if (!budget) {
      throw new NotFoundException('Budget not found.');
    }
    if (patch.name?.trim()) budget.name = patch.name.trim();
    if (patch.limitAmount) {
      const limitMinor = parseMajorToMinor(patch.limitAmount, budget.currency);
      if (limitMinor <= 0n) throw new BadRequestException('Budget limit must be positive.');
      budget.limitMinor = limitMinor.toString();
    }
    return this.budgetRepo.save(budget);
  }

  /**
   * Computes deterministic actual spend, remaining room, burn-rate pace projection,
   * and 75%/90%/100% alert state strictly from posted double-entry ledger lines.
   */
  async listWithActuals(userId: string): Promise<BudgetStatusView[]> {
    const budgets = await this.budgetRepo.find({
      where: { userId, isActive: true },
      order: { createdAt: 'DESC' },
    });
    if (budgets.length === 0) {
      return [];
    }

    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const daysInMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0),
    ).getUTCDate();
    const elapsedDays = Math.max(now.getUTCDate(), 1);

    const results: BudgetStatusView[] = [];

    for (const budget of budgets) {
      const qb = this.entryRepo
        .createQueryBuilder('entry')
        .innerJoin('entry.transaction', 'tx')
        .innerJoin('entry.account', 'acc')
        .select('COALESCE(SUM(entry.amount_minor), 0)', 'totalSpent')
        .where('tx.user_id = :userId', { userId })
        .andWhere('tx.status IN (:...statuses)', {
          statuses: [TransactionStatus.POSTED, TransactionStatus.RECONCILED],
        })
        .andWhere('tx.occurred_at >= :monthStart', { monthStart })
        .andWhere('entry.direction = :dir', { dir: EntryDirection.DEBIT })
        .andWhere('acc.type = :accType', { accType: AccountType.EXPENSE_CATEGORY })
        .andWhere('entry.currency = :currency', { currency: budget.currency });

      if (budget.accountId) {
        qb.andWhere('entry.account_id = :accountId', { accountId: budget.accountId });
      } else if (budget.lifeBucket) {
        qb.andWhere('entry.life_bucket = :lifeBucket', { lifeBucket: budget.lifeBucket });
      }

      const raw = await qb.getRawOne<{ totalSpent: string }>();
      const spentMinor = BigInt(raw?.totalSpent ?? '0');
      const limitMinor = BigInt(budget.limitMinor);
      const remainingMinor = limitMinor - spentMinor;

      const percentUsed = Number((spentMinor * 10000n) / limitMinor) / 100;
      const projectedMinor = (spentMinor * BigInt(daysInMonth)) / BigInt(elapsedDays);

      let alertState = BudgetAlertState.ON_TRACK;
      if (percentUsed >= 100) {
        alertState = BudgetAlertState.BREACHED_100;
      } else if (percentUsed >= 90) {
        alertState = BudgetAlertState.CRITICAL_90;
      } else if (percentUsed >= 75) {
        alertState = BudgetAlertState.WARNING_75;
      }

      results.push({
        id: budget.id,
        name: budget.name,
        lifeBucket: budget.lifeBucket,
        accountId: budget.accountId,
        period: budget.period,
        currency: budget.currency,
        rolloverEnabled: budget.rolloverEnabled,
        limitMinor: limitMinor.toString(),
        spentMinor: spentMinor.toString(),
        remainingMinor: remainingMinor.toString(),
        percentUsed,
        projectedPeriodEndMinor: projectedMinor.toString(),
        alertState,
      });
    }

    return results;
  }
}
