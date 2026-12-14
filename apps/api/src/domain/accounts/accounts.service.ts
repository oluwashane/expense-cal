import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AccountType,
  EntryDirection,
  getNormalBalanceForAccountType,
  LifeBucket,
  NormalBalance,
  normalizeCurrencyCode,
  TransactionStatus,
} from '@expense-cal/shared';
import { EntityManager, Repository } from 'typeorm';
import { LedgerEntryEntity } from '../ledger/entities/ledger-entry.entity';
import { CreateAccountDto } from './dto/create-account.dto';
import { AccountEntity } from './entities/account.entity';

export interface AccountBalanceView {
  accountId: string;
  name: string;
  type: AccountType;
  normalBalance: NormalBalance;
  currency: string;
  lifeBucket: LifeBucket | null;
  nativeBalanceMinor: string;
  baseBalanceMinor: string;
}

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(AccountEntity)
    private readonly accountRepo: Repository<AccountEntity>,
    @InjectRepository(LedgerEntryEntity)
    private readonly entryRepo: Repository<LedgerEntryEntity>,
  ) {}

  async list(userId: string, includeArchived = false): Promise<AccountEntity[]> {
    return this.accountRepo.find({
      where: includeArchived ? { userId } : { userId, isArchived: false },
      order: { type: 'ASC', name: 'ASC' },
    });
  }

  async create(userId: string, dto: CreateAccountDto): Promise<AccountEntity> {
    const currency = normalizeCurrencyCode(dto.currency);
    const existing = await this.accountRepo.findOne({
      where: { userId, name: dto.name.trim() },
    });
    if (existing) {
      throw new ConflictException(`An account named "${dto.name}" already exists.`);
    }

    const account = this.accountRepo.create({
      userId,
      name: dto.name.trim(),
      type: dto.type,
      normalBalance: getNormalBalanceForAccountType(dto.type),
      currency,
      lifeBucket: dto.lifeBucket ?? null,
      isSystem: false,
      isArchived: false,
    });
    return this.accountRepo.save(account);
  }

  async archive(userId: string, accountId: string): Promise<AccountEntity> {
    const account = await this.accountRepo.findOne({ where: { id: accountId, userId } });
    if (!account) {
      throw new NotFoundException('Account not found.');
    }
    account.isArchived = true;
    return this.accountRepo.save(account);
  }

  async archiveCustomAccounts(userId: string): Promise<number> {
    const res = await this.accountRepo.update(
      { userId, isSystem: false, isArchived: false },
      { isArchived: true },
    );
    return res.affected ?? 0;
  }

  /**
   * Computes exact account balances directly from posted/reconciled double-entry ledger lines.
   * Zero mutable balance columns -> zero balance drift.
   */
  async getBalances(userId: string): Promise<AccountBalanceView[]> {
    const accounts = await this.list(userId, false);
    if (accounts.length === 0) {
      return [];
    }

    const rows = await this.entryRepo
      .createQueryBuilder('entry')
      .innerJoin('entry.transaction', 'tx')
      .select('entry.account_id', 'accountId')
      .addSelect('entry.direction', 'direction')
      .addSelect('COALESCE(SUM(entry.amount_minor), 0)', 'sumNative')
      .addSelect('COALESCE(SUM(entry.base_amount_minor), 0)', 'sumBase')
      .where('tx.user_id = :userId', { userId })
      .andWhere('tx.status IN (:...statuses)', {
        statuses: [TransactionStatus.POSTED, TransactionStatus.RECONCILED],
      })
      .groupBy('entry.account_id')
      .addGroupBy('entry.direction')
      .getRawMany<{
        accountId: string;
        direction: EntryDirection;
        sumNative: string;
        sumBase: string;
      }>();

    const totals = new Map<
      string,
      { debitNative: bigint; creditNative: bigint; debitBase: bigint; creditBase: bigint }
    >();

    for (const row of rows) {
      const curr = totals.get(row.accountId) ?? {
        debitNative: 0n,
        creditNative: 0n,
        debitBase: 0n,
        creditBase: 0n,
      };
      if (row.direction === EntryDirection.DEBIT) {
        curr.debitNative += BigInt(row.sumNative);
        curr.debitBase += BigInt(row.sumBase);
      } else {
        curr.creditNative += BigInt(row.sumNative);
        curr.creditBase += BigInt(row.sumBase);
      }
      totals.set(row.accountId, curr);
    }

    return accounts.map((acc) => {
      const t = totals.get(acc.id) ?? {
        debitNative: 0n,
        creditNative: 0n,
        debitBase: 0n,
        creditBase: 0n,
      };
      const nativeBal =
        acc.normalBalance === NormalBalance.DEBIT
          ? t.debitNative - t.creditNative
          : t.creditNative - t.debitNative;
      const baseBal =
        acc.normalBalance === NormalBalance.DEBIT
          ? t.debitBase - t.creditBase
          : t.creditBase - t.debitBase;

      return {
        accountId: acc.id,
        name: acc.name,
        type: acc.type,
        normalBalance: acc.normalBalance,
        currency: acc.currency,
        lifeBucket: acc.lifeBucket,
        nativeBalanceMinor: nativeBal.toString(),
        baseBalanceMinor: baseBal.toString(),
      };
    });
  }

  /**
   * Seeds an enterprise personal finance chart of accounts for a newly registered user.
   */
  async seedDefaultAccounts(
    userId: string,
    baseCurrency: string,
    manager?: EntityManager,
  ): Promise<AccountEntity[]> {
    const repo = manager ? manager.getRepository(AccountEntity) : this.accountRepo;
    const currency = normalizeCurrencyCode(baseCurrency);

    const defaults: Array<{
      name: string;
      type: AccountType;
      lifeBucket: LifeBucket | null;
      isSystem: boolean;
    }> = [
      { name: 'Main Bank Account', type: AccountType.BANK, lifeBucket: null, isSystem: true },
      { name: 'Cash Wallet', type: AccountType.CASH_WALLET, lifeBucket: null, isSystem: true },
      { name: 'Rent Sinking Fund', type: AccountType.GOAL_SINKING_FUND, lifeBucket: LifeBucket.GOAL_FUND, isSystem: false },
      { name: 'Car Goal Fund', type: AccountType.GOAL_SINKING_FUND, lifeBucket: LifeBucket.GOAL_FUND, isSystem: false },
      { name: 'Investment Portfolio', type: AccountType.INVESTMENT, lifeBucket: LifeBucket.INVESTMENT, isSystem: false },
      { name: 'Income: Salary', type: AccountType.INCOME_SOURCE, lifeBucket: LifeBucket.INCOME, isSystem: true },
      { name: 'Income: Gigs & Freelance', type: AccountType.INCOME_SOURCE, lifeBucket: LifeBucket.INCOME, isSystem: true },
      { name: 'Expense: Rent & Fixed Bills', type: AccountType.EXPENSE_CATEGORY, lifeBucket: LifeBucket.FIXED_OBLIGATION, isSystem: true },
      { name: 'Expense: Essential Needs', type: AccountType.EXPENSE_CATEGORY, lifeBucket: LifeBucket.NEEDS, isSystem: true },
      { name: 'Expense: Lifestyle & Wants', type: AccountType.EXPENSE_CATEGORY, lifeBucket: LifeBucket.WANTS, isSystem: true },
      { name: 'Expense: Untracked Cash Leakage', type: AccountType.EXPENSE_CATEGORY, lifeBucket: LifeBucket.LEAKAGE_IMPULSE, isSystem: true },
      { name: 'Equity: Opening Balances', type: AccountType.EQUITY_OPENING, lifeBucket: null, isSystem: true },
    ];

    const entities = defaults.map((item) =>
      repo.create({
        userId,
        name: item.name,
        type: item.type,
        normalBalance: getNormalBalanceForAccountType(item.type),
        currency,
        lifeBucket: item.lifeBucket,
        isSystem: item.isSystem,
        isArchived: false,
      }),
    );

    return repo.save(entities);
  }
}
