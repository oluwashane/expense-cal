import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  GoalPriority,
  LifeBucket,
  parseMajorToMinor,
} from '@expense-cal/shared';
import { Repository } from 'typeorm';
import { AccountsService } from '../accounts/accounts.service';
import { AccountEntity } from '../accounts/entities/account.entity';
import { LedgerService } from '../ledger/ledger.service';
import { ContributeGoalDto, CreateGoalDto } from './dto/goal.dto';
import { GoalEntity } from './entities/goal.entity';

export interface GoalProgressView {
  id: string;
  name: string;
  accountId: string;
  accountName: string;
  currency: string;
  priority: GoalPriority;
  targetDate: Date | null;
  targetAmountMinor: string;
  currentAmountMinor: string;
  remainingMinor: string;
  percentComplete: number;
  requiredMonthlyMinor: string | null;
}

@Injectable()
export class GoalsService {
  constructor(
    @InjectRepository(GoalEntity)
    private readonly goalRepo: Repository<GoalEntity>,
    @InjectRepository(AccountEntity)
    private readonly accountRepo: Repository<AccountEntity>,
    private readonly accountsService: AccountsService,
    private readonly ledgerService: LedgerService,
  ) {}

  async create(userId: string, dto: CreateGoalDto): Promise<GoalEntity> {
    const account = await this.accountRepo.findOne({
      where: { id: dto.accountId, userId, isArchived: false },
    });
    if (!account) {
      throw new NotFoundException('Goal account not found.');
    }

    const targetMinor = parseMajorToMinor(dto.targetAmount, account.currency);
    if (targetMinor <= 0n) {
      throw new BadRequestException('Target amount must be strictly positive.');
    }

    const goal = this.goalRepo.create({
      userId,
      name: dto.name.trim(),
      accountId: account.id,
      targetAmountMinor: targetMinor.toString(),
      currency: account.currency,
      targetDate: dto.targetDate ? new Date(dto.targetDate) : null,
      priority: dto.priority ?? GoalPriority.HIGH,
    });
    return this.goalRepo.save(goal);
  }

  async listWithProgress(userId: string): Promise<GoalProgressView[]> {
    const goals = await this.goalRepo.find({
      where: { userId },
      relations: { account: true },
      order: { createdAt: 'DESC' },
    });
    if (goals.length === 0) {
      return [];
    }

    const balances = await this.accountsService.getBalances(userId);
    const balanceMap = new Map(balances.map((b) => [b.accountId, BigInt(b.nativeBalanceMinor)]));
    const now = Date.now();

    return goals.map((goal) => {
      const targetMinor = BigInt(goal.targetAmountMinor);
      const currentMinor = balanceMap.get(goal.accountId) ?? 0n;
      const remainingMinor = targetMinor > currentMinor ? targetMinor - currentMinor : 0n;
      const percentComplete = Math.min(
        100,
        Number((currentMinor * 10000n) / targetMinor) / 100,
      );

      let requiredMonthlyMinor: string | null = null;
      if (goal.targetDate && remainingMinor > 0n) {
        const diffMs = goal.targetDate.getTime() - now;
        const months = Math.max(1, Math.ceil(diffMs / (30.4375 * 24 * 60 * 60 * 1000)));
        requiredMonthlyMinor = ((remainingMinor + BigInt(months) - 1n) / BigInt(months)).toString();
      }

      return {
        id: goal.id,
        name: goal.name,
        accountId: goal.accountId,
        accountName: goal.account?.name ?? 'Goal Account',
        currency: goal.currency,
        priority: goal.priority,
        targetDate: goal.targetDate,
        targetAmountMinor: targetMinor.toString(),
        currentAmountMinor: currentMinor.toString(),
        remainingMinor: remainingMinor.toString(),
        percentComplete,
        requiredMonthlyMinor,
      };
    });
  }

  async contribute(userId: string, goalId: string, dto: ContributeGoalDto) {
    const goal = await this.goalRepo.findOne({ where: { id: goalId, userId } });
    if (!goal) {
      throw new NotFoundException('Goal not found.');
    }

    return this.ledgerService.quickPostFlow(userId, {
      description: dto.memo?.trim() || `Goal contribution: ${goal.name}`,
      debitAccountId: goal.accountId,
      creditAccountId: dto.sourceAccountId,
      amount: dto.amount,
      lifeBucket: LifeBucket.GOAL_FUND,
    });
  }

  async update(
    userId: string,
    goalId: string,
    patch: { name?: string; targetAmount?: string; priority?: GoalPriority },
  ): Promise<GoalEntity> {
    const goal = await this.goalRepo.findOne({ where: { id: goalId, userId } });
    if (!goal) {
      throw new NotFoundException('Goal not found.');
    }
    if (patch.name?.trim()) goal.name = patch.name.trim();
    if (patch.targetAmount) {
      const targetMinor = parseMajorToMinor(patch.targetAmount, goal.currency);
      if (targetMinor <= 0n) throw new BadRequestException('Target amount must be positive.');
      goal.targetAmountMinor = targetMinor.toString();
    }
    if (patch.priority) goal.priority = patch.priority;
    return this.goalRepo.save(goal);
  }

  async delete(userId: string, goalId: string): Promise<{ success: true }> {
    const goal = await this.goalRepo.findOne({ where: { id: goalId, userId } });
    if (!goal) {
      throw new NotFoundException('Goal not found.');
    }
    await this.goalRepo.remove(goal);
    return { success: true };
  }

  async clearAll(userId: string): Promise<number> {
    const res = await this.goalRepo.delete({ userId });
    return res.affected ?? 0;
  }
}
