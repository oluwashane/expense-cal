import { EntryDirection } from './enums';

export interface LedgerEntryDraft {
  accountId: string;
  direction: EntryDirection;
  amountMinor: bigint;
  currency: string;
  baseAmountMinor: bigint;
}

export interface BalanceValidationResult {
  valid: boolean;
  errors: string[];
  totalBaseDebit: bigint;
  totalBaseCredit: bigint;
}

/**
 * Enforces core double-entry accounting invariants:
 * 1. At least 2 entry lines.
 * 2. Every entry amountMinor and baseAmountMinor must be strictly > 0n.
 * 3. Total baseAmountMinor of DEBIT lines must equal total baseAmountMinor of CREDIT lines.
 * 4. If all lines share a single currency, native DEBIT must also equal native CREDIT.
 */
export function validateBalancedEntries(entries: LedgerEntryDraft[]): BalanceValidationResult {
  const errors: string[] = [];

  if (entries.length < 2) {
    errors.push('A double-entry transaction must have at least 2 entry lines.');
  }

  let totalBaseDebit = 0n;
  let totalBaseCredit = 0n;
  let hasDebit = false;
  let hasCredit = false;
  const currencies = new Set<string>();
  const nativeTotalsByCurrency = new Map<string, { debit: bigint; credit: bigint }>();

  for (let i = 0; i < entries.length; i++) {
    const line = entries[i];
    if (line.amountMinor <= 0n) {
      errors.push(`Line ${i + 1}: amountMinor must be strictly positive.`);
    }
    if (line.baseAmountMinor <= 0n) {
      errors.push(`Line ${i + 1}: baseAmountMinor must be strictly positive.`);
    }

    const code = line.currency.toUpperCase();
    currencies.add(code);
    const bucket = nativeTotalsByCurrency.get(code) ?? { debit: 0n, credit: 0n };

    if (line.direction === EntryDirection.DEBIT) {
      hasDebit = true;
      totalBaseDebit += line.baseAmountMinor;
      bucket.debit += line.amountMinor;
    } else {
      hasCredit = true;
      totalBaseCredit += line.baseAmountMinor;
      bucket.credit += line.amountMinor;
    }
    nativeTotalsByCurrency.set(code, bucket);
  }

  if (!hasDebit || !hasCredit) {
    errors.push('Transaction must contain at least one DEBIT and one CREDIT entry.');
  }

  if (totalBaseDebit !== totalBaseCredit) {
    errors.push(
      `Base currency imbalance: debits (${totalBaseDebit.toString()}) !== credits (${totalBaseCredit.toString()}).`,
    );
  }

  if (currencies.size === 1) {
    const [onlyCurrency] = Array.from(currencies);
    const totals = nativeTotalsByCurrency.get(onlyCurrency)!;
    if (totals.debit !== totals.credit) {
      errors.push(
        `Native ${onlyCurrency} imbalance: debits (${totals.debit.toString()}) !== credits (${totals.credit.toString()}).`,
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    totalBaseDebit,
    totalBaseCredit,
  };
}
