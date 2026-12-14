import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AccountType,
  convertMinorUnits,
  EntryDirection,
  FX_RATE_SCALE,
  getCurrencyMeta,
  LedgerEntryDraft,
  LifeBucket,
  NormalBalance,
  parseFxRateToScaled,
  parseMajorToMinor,
  TransactionProvenance,
  TransactionStatus,
  validateBalancedEntries,
} from '@expense-cal/shared';
import { DataSource, In, Repository } from 'typeorm';
import { AccountsService } from '../accounts/accounts.service';
import { AccountEntity } from '../accounts/entities/account.entity';
import { UserEntity } from '../../auth/entities/user.entity';
import { FxService } from '../fx/fx.service';
import {
  PostLedgerTransactionDto,
  QuickPostFlowDto,
  ReconcileCashDto,
  ReverseTransactionDto,
} from './dto/ledger.dto';
import { LedgerEntryEntity } from './entities/ledger-entry.entity';
import { LedgerTransactionEntity } from './entities/ledger-transaction.entity';

export interface NetWorthSummary {
  baseCurrency: string;
  totalAssetsMinor: string;
  totalLiabilitiesMinor: string;
  netWorthMinor: string;
  breakdown: {
    bankMinor: string;
    cashWalletMinor: string;
    investmentsMinor: string;
    goalFundsMinor: string;
    creditDebtMinor: string;
  };
}

@Injectable()
export class LedgerService {
  constructor(
    @InjectRepository(LedgerTransactionEntity)
    private readonly txRepo: Repository<LedgerTransactionEntity>,
    @InjectRepository(AccountEntity)
    private readonly accountRepo: Repository<AccountEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    private readonly fxService: FxService,
    private readonly accountsService: AccountsService,
    private readonly dataSource: DataSource,
  ) {}

  async postTransaction(
    userId: string,
    dto: PostLedgerTransactionDto,
  ): Promise<LedgerTransactionEntity> {
    if (dto.idempotencyKey) {
      const existing = await this.txRepo.findOne({
        where: { userId, idempotencyKey: dto.idempotencyKey },
        relations: { entries: true },
      });
      if (existing) {
        return existing;
      }
    }

    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const accountIds = Array.from(new Set(dto.entries.map((e) => e.accountId)));
    const accounts = await this.accountRepo.find({
      where: { id: In(accountIds), userId, isArchived: false },
    });
    const accountMap = new Map(accounts.map((a) => [a.id, a]));
    if (accountMap.size !== accountIds.length) {
      throw new BadRequestException(
        'One or more referenced accounts do not exist, belong to another user, or are archived.',
      );
    }

    const occurredAt = dto.occurredAt ? new Date(dto.occurredAt) : new Date();
    const drafts: LedgerEntryDraft[] = [];
    const preparedEntries: Partial<LedgerEntryEntity>[] = [];

    for (const line of dto.entries) {
      const account = accountMap.get(line.accountId)!;
      const amountMinor = parseMajorToMinor(line.amount, account.currency);
      const fxRateScaled =
        account.currency === user.baseCurrency
          ? FX_RATE_SCALE
          : line.fxRateOverride
            ? parseFxRateToScaled(line.fxRateOverride)
            : await this.fxService.resolveRateScaled(
                userId,
                account.currency,
                user.baseCurrency,
                occurredAt,
              );

      const baseAmountMinor = convertMinorUnits(
        amountMinor,
        account.currency,
        user.baseCurrency,
        fxRateScaled,
      );

      drafts.push({
        accountId: account.id,
        direction: line.direction,
        amountMinor,
        currency: account.currency,
        baseAmountMinor,
      });

      preparedEntries.push({
        accountId: account.id,
        direction: line.direction,
        amountMinor: amountMinor.toString(),
        currency: account.currency,
        baseAmountMinor: baseAmountMinor.toString(),
        baseCurrency: user.baseCurrency,
        fxRateScaled: fxRateScaled.toString(),
        lifeBucket: line.lifeBucket ?? account.lifeBucket ?? null,
        memo: line.memo ?? null,
      });
    }

    const validation = validateBalancedEntries(drafts);
    if (!validation.valid) {
      throw new BadRequestException({
        message: 'Double-entry ledger invariant violation',
        errors: validation.errors,
      });
    }

    return this.dataSource.transaction(async (manager) => {
      const txRepo = manager.getRepository(LedgerTransactionEntity);
      const entryRepo = manager.getRepository(LedgerEntryEntity);

      const tx = txRepo.create({
        userId,
        occurredAt,
        description: dto.description.trim(),
        merchantNormalized: dto.merchantNormalized?.trim() ?? null,
        status: TransactionStatus.POSTED,
        provenance: dto.provenance ?? TransactionProvenance.MANUAL,
        idempotencyKey: dto.idempotencyKey ?? null,
        reversedTransactionId: null,
        metadata: dto.metadata ?? null,
      });

      const savedTx = await txRepo.save(tx);
      const entryEntities = preparedEntries.map((entry) =>
        entryRepo.create({
          ...entry,
          transactionId: savedTx.id,
        }),
      );
      savedTx.entries = await entryRepo.save(entryEntities);
      return savedTx;
    });
  }

  async quickPostFlow(userId: string, dto: QuickPostFlowDto): Promise<LedgerTransactionEntity> {
    if (dto.debitAccountId === dto.creditAccountId) {
      throw new BadRequestException('debitAccountId and creditAccountId must be different.');
    }

    return this.postTransaction(userId, {
      description: dto.description,
      occurredAt: dto.occurredAt,
      idempotencyKey: dto.idempotencyKey,
      provenance: TransactionProvenance.MANUAL,
      entries: [
        {
          accountId: dto.debitAccountId,
          direction: EntryDirection.DEBIT,
          amount: dto.amount,
          fxRateOverride: dto.fxRateOverride,
          lifeBucket: dto.lifeBucket,
        },
        {
          accountId: dto.creditAccountId,
          direction: EntryDirection.CREDIT,
          amount: dto.amount,
          fxRateOverride: dto.fxRateOverride,
          lifeBucket: dto.lifeBucket,
        },
      ],
    });
  }

  async listTransactions(userId: string, limit = 50): Promise<LedgerTransactionEntity[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    return this.txRepo.find({
      where: { userId },
      relations: { entries: { account: true } },
      order: { occurredAt: 'DESC', createdAt: 'DESC' },
      take: safeLimit,
    });
  }

  /**
   * Immutable accounting reversal: marks original transaction VOIDED and posts an
   * exact mirror-image compensating transaction (swapping DEBIT <-> CREDIT).
   */
  async reverseTransaction(
    userId: string,
    transactionId: string,
    dto: ReverseTransactionDto,
  ): Promise<LedgerTransactionEntity> {
    const original = await this.txRepo.findOne({
      where: { id: transactionId, userId },
      relations: { entries: true },
    });
    if (!original) {
      throw new NotFoundException('Transaction not found.');
    }
    if (original.status === TransactionStatus.VOIDED) {
      throw new ConflictException('Transaction has already been voided and reversed.');
    }

    return this.dataSource.transaction(async (manager) => {
      const txRepo = manager.getRepository(LedgerTransactionEntity);
      const entryRepo = manager.getRepository(LedgerEntryEntity);

      original.status = TransactionStatus.VOIDED;
      await txRepo.save(original);

      const reversalTx = await txRepo.save(
        txRepo.create({
          userId,
          occurredAt: new Date(),
          description: `REVERSAL: ${original.description} (${dto.reason})`,
          merchantNormalized: original.merchantNormalized,
          status: TransactionStatus.VOIDED,
          provenance: TransactionProvenance.REVERSAL,
          idempotencyKey: `reversal:${original.id}`,
          reversedTransactionId: original.id,
          metadata: { reason: dto.reason, originalTransactionId: original.id },
        }),
      );

      const reversedEntries = original.entries.map((entry) =>
        entryRepo.create({
          transactionId: reversalTx.id,
          accountId: entry.accountId,
          direction:
            entry.direction === EntryDirection.DEBIT
              ? EntryDirection.CREDIT
              : EntryDirection.DEBIT,
          amountMinor: entry.amountMinor,
          currency: entry.currency,
          baseAmountMinor: entry.baseAmountMinor,
          baseCurrency: entry.baseCurrency,
          fxRateScaled: entry.fxRateScaled,
          lifeBucket: entry.lifeBucket,
          memo: `Reversal of entry ${entry.id}`,
        }),
      );
      reversalTx.entries = await entryRepo.save(reversedEntries);
      return reversalTx;
    });
  }

  async getNetWorthSummary(userId: string): Promise<NetWorthSummary> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const balances = await this.accountsService.getBalances(userId);
    let bankMinor = 0n;
    let cashWalletMinor = 0n;
    let investmentsMinor = 0n;
    let goalFundsMinor = 0n;
    let creditDebtMinor = 0n;

    for (const acc of balances) {
      const baseBal = BigInt(acc.baseBalanceMinor);
      switch (acc.type) {
        case AccountType.BANK:
          bankMinor += baseBal;
          break;
        case AccountType.CASH_WALLET:
          cashWalletMinor += baseBal;
          break;
        case AccountType.INVESTMENT:
          investmentsMinor += baseBal;
          break;
        case AccountType.GOAL_SINKING_FUND:
          goalFundsMinor += baseBal;
          break;
        case AccountType.CREDIT_CARD:
          creditDebtMinor += baseBal;
          break;
        default:
          break;
      }
    }

    const totalAssetsMinor =
      bankMinor + cashWalletMinor + investmentsMinor + goalFundsMinor;
    const totalLiabilitiesMinor = creditDebtMinor;
    const netWorthMinor = totalAssetsMinor - totalLiabilitiesMinor;

    return {
      baseCurrency: user.baseCurrency,
      totalAssetsMinor: totalAssetsMinor.toString(),
      totalLiabilitiesMinor: totalLiabilitiesMinor.toString(),
      netWorthMinor: netWorthMinor.toString(),
      breakdown: {
        bankMinor: bankMinor.toString(),
        cashWalletMinor: cashWalletMinor.toString(),
        investmentsMinor: investmentsMinor.toString(),
        goalFundsMinor: goalFundsMinor.toString(),
        creditDebtMinor: creditDebtMinor.toString(),
      },
    };
  }

  /**
   * Reconciles a Cash Wallet against counted physical cash on hand.
   * Any missing difference is posted as an immutable RECONCILIATION leakage entry.
   */
  async reconcileCashWallet(userId: string, dto: ReconcileCashDto) {
    const balances = await this.accountsService.getBalances(userId);
    const cashAcc = balances.find((b) => b.accountId === dto.cashAccountId);
    if (!cashAcc) {
      throw new NotFoundException('Cash wallet account not found.');
    }

    const currentMinor = BigInt(cashAcc.nativeBalanceMinor);
    const countedMinor = parseMajorToMinor(dto.countedCashAmount, cashAcc.currency);
    const missingMinor = currentMinor - countedMinor;

    if (missingMinor <= 0n) {
      return {
        reconciled: true,
        missingMinor: '0',
        transaction: null,
        message: 'Cash wallet matches or exceeds counted cash. No leakage entry posted.',
      };
    }

    const { minorUnits } = getCurrencyMeta(cashAcc.currency);
    const amountDecimal =
      minorUnits === 0
        ? missingMinor.toString()
        : `${missingMinor.toString().padStart(minorUnits + 1, '0').slice(0, -minorUnits)}.${missingMinor
            .toString()
            .padStart(minorUnits + 1, '0')
            .slice(-minorUnits)}`;

    const tx = await this.postTransaction(userId, {
      description: dto.memo?.trim() || 'Cash Wallet Reconciliation — Untracked Cash Leakage',
      provenance: TransactionProvenance.RECONCILIATION,
      entries: [
        {
          accountId: dto.leakageExpenseAccountId,
          direction: EntryDirection.DEBIT,
          amount: amountDecimal,
          lifeBucket: LifeBucket.LEAKAGE_IMPULSE,
        },
        {
          accountId: dto.cashAccountId,
          direction: EntryDirection.CREDIT,
          amount: amountDecimal,
          lifeBucket: LifeBucket.LEAKAGE_IMPULSE,
        },
      ],
    });

    return {
      reconciled: true,
      missingMinor: missingMinor.toString(),
      transaction: tx,
      message: 'Untracked cash leakage recorded cleanly.',
    };
  }

  private minorToDecimalString(minor: bigint, currency: string): string {
    const abs = minor < 0n ? -minor : minor;
    const { minorUnits } = getCurrencyMeta(currency);
    if (minorUnits === 0) return abs.toString();
    const padded = abs.toString().padStart(minorUnits + 1, '0');
    return `${padded.slice(0, -minorUnits)}.${padded.slice(-minorUnits)}`;
  }

  /**
   * Deterministically sets an account to an exact target balance by posting a balanced
   * double-entry adjustment against Equity: Opening Balances.
   */
  async setAccountBalance(
    userId: string,
    accountId: string,
    targetAmount: string,
    memo?: string,
  ) {
    const balances = await this.accountsService.getBalances(userId);
    const targetAcc = balances.find((b) => b.accountId === accountId);
    if (!targetAcc) {
      throw new NotFoundException('Account not found.');
    }

    const equityAcc = balances.find((b) => b.type === AccountType.EQUITY_OPENING);
    if (!equityAcc) {
      throw new BadRequestException('Equity opening balance account not found.');
    }

    const currentMinor = BigInt(targetAcc.nativeBalanceMinor);
    const desiredMinor = parseMajorToMinor(targetAmount, targetAcc.currency);
    const delta = desiredMinor - currentMinor;

    if (delta === 0n) {
      return { adjusted: false, transaction: null };
    }

    const amountDecimal = this.minorToDecimalString(delta, targetAcc.currency);
    const isDebitNormal = targetAcc.normalBalance === NormalBalance.DEBIT;
    const targetDir =
      (delta > 0n && isDebitNormal) || (delta < 0n && !isDebitNormal)
        ? EntryDirection.DEBIT
        : EntryDirection.CREDIT;
    const equityDir =
      targetDir === EntryDirection.DEBIT ? EntryDirection.CREDIT : EntryDirection.DEBIT;

    const tx = await this.postTransaction(userId, {
      description: memo?.trim() || `Balance adjustment: ${targetAcc.name}`,
      provenance: TransactionProvenance.RECONCILIATION,
      entries: [
        { accountId: targetAcc.accountId, direction: targetDir, amount: amountDecimal },
        { accountId: equityAcc.accountId, direction: equityDir, amount: amountDecimal },
      ],
    });

    return { adjusted: true, transaction: tx };
  }

  /**
   * Resets all posted transactions and user money account balances cleanly to 0
   * by posting immutable mirror-image reversal entries (preserving double-entry invariants)
   * so Net Worth, 30d Inflow, 30d Expense, and 30d Leakage all drop to 0.
   */
  async resetAssetBalancesToZero(userId: string, memo?: string): Promise<number> {
    const activeTxs = await this.txRepo.find({
      where: {
        userId,
        status: In([TransactionStatus.POSTED, TransactionStatus.RECONCILED]),
      },
      order: { occurredAt: 'DESC', createdAt: 'DESC' },
    });

    let reversedCount = 0;
    for (const tx of activeTxs) {
      if (tx.provenance === TransactionProvenance.REVERSAL) {
        continue;
      }
      await this.reverseTransaction(userId, tx.id, {
        reason: memo?.trim() || 'Full ledger reset to zero requested by user',
      });
      reversedCount += 1;
    }

    return reversedCount;
  }

  /**
   * Exports the user's complete double-entry ledger & balances in JSON or RFC-4180 CSV
   * for zero-loss personal backups and offline accounting audits.
   */
  async exportLedger(userId: string, format: 'json' | 'csv' = 'json') {
    const [netWorth, balances, transactions] = await Promise.all([
      this.getNetWorthSummary(userId),
      this.accountsService.getBalances(userId),
      this.txRepo.find({
        where: { userId },
        relations: { entries: { account: true } },
        order: { occurredAt: 'DESC', createdAt: 'DESC' },
      }),
    ]);

    if (format === 'json') {
      return {
        exportedAt: new Date().toISOString(),
        netWorth,
        balances,
        transactionCount: transactions.length,
        transactions,
      };
    }

    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = [
      'occurredAt',
      'transactionId',
      'status',
      'provenance',
      'description',
      'accountName',
      'accountType',
      'direction',
      'amountMinor',
      'currency',
      'baseAmountMinor',
      'baseCurrency',
      'lifeBucket',
    ].join(',');

    const rows: string[] = [header];
    for (const tx of transactions) {
      for (const entry of tx.entries ?? []) {
        rows.push(
          [
            esc(tx.occurredAt.toISOString()),
            esc(tx.id),
            esc(tx.status),
            esc(tx.provenance),
            esc(tx.description),
            esc(entry.account?.name ?? entry.accountId),
            esc(entry.account?.type ?? ''),
            esc(entry.direction),
            esc(entry.amountMinor),
            esc(entry.currency),
            esc(entry.baseAmountMinor),
            esc(entry.baseCurrency),
            esc(entry.lifeBucket ?? ''),
          ].join(','),
        );
      }
    }

    return {
      exportedAt: new Date().toISOString(),
      filename: `expensecal-ledger-${new Date().toISOString().slice(0, 10)}.csv`,
      mimeType: 'text/csv;charset=utf-8',
      content: rows.join('\n'),
    };
  }
}
