import type {
  AccountType,
  EntryDirection,
  LifeBucket,
  NormalBalance,
  TransactionProvenance,
  TransactionStatus,
} from '@expense-cal/shared';
import { request } from '@/utils/request';

export interface AccountBalance {
  accountId: string;
  name: string;
  type: AccountType;
  normalBalance: NormalBalance;
  currency: string;
  lifeBucket: LifeBucket | null;
  nativeBalanceMinor: string;
  baseBalanceMinor: string;
}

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

export interface LedgerEntryRecord {
  id: string;
  accountId: string;
  direction: EntryDirection;
  amountMinor: string;
  currency: string;
  baseAmountMinor: string;
  baseCurrency: string;
  lifeBucket: LifeBucket | null;
  account?: { id: string; name: string; type: AccountType };
}

export interface LedgerTransactionRecord {
  id: string;
  occurredAt: string;
  description: string;
  status: TransactionStatus;
  provenance: TransactionProvenance;
  entries: LedgerEntryRecord[];
}

export function fetchAccountBalances() {
  return request<AccountBalance[]>('/accounts/balances');
}

export function fetchNetWorth() {
  return request<NetWorthSummary>('/ledger/net-worth');
}

export function fetchLedgerTransactions(limit = 30) {
  return request<LedgerTransactionRecord[]>(`/ledger/transactions?limit=${limit}`);
}

export function quickPostLedgerFlow(payload: {
  description: string;
  debitAccountId: string;
  creditAccountId: string;
  amount: string;
  lifeBucket?: LifeBucket;
}) {
  return request<LedgerTransactionRecord>('/ledger/quick-post', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function reconcileCashWalletRequest(payload: {
  cashAccountId: string;
  leakageExpenseAccountId: string;
  countedCashAmount: string;
  memo?: string;
}) {
  return request<{
    reconciled: boolean;
    missingMinor: string;
    message: string;
  }>('/ledger/reconcile-cash', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function reverseLedgerTransactionRequest(id: string, reason: string) {
  return request<LedgerTransactionRecord>(`/ledger/transactions/${id}/reverse`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export function exportLedgerRequest(format: 'csv' | 'json' = 'csv') {
  return request<{ format: string; content?: string; transactions?: unknown[] }>(
    `/ledger/export?format=${format}`,
  );
}

export interface FxRateSnapshot {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rateScaled: string;
  effectiveAt: string;
  source: string;
}

export function fetchFxRates() {
  return request<FxRateSnapshot[]>('/fx/rates');
}

export function recordFxRateRequest(payload: {
  fromCurrency: string;
  toCurrency: string;
  rate: string;
  source?: string;
}) {
  return request<FxRateSnapshot>('/fx/rates', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
