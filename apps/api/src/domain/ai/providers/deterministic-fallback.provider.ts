import { AccountType, LifeBucket } from '@expense-cal/shared';
import {
  AiAccountContext,
  AiExtractionResult,
  AiProviderAdapter,
  RawExtractedFlow,
} from '../ai-provider.interface';

/**
 * Deterministic multi-clause financial parser used when no external LLM API key
 * is configured or as a resilient fallback. Guarantees zero hallucinated numbers.
 */
export class DeterministicFallbackProvider implements AiProviderAdapter {
  readonly name = 'deterministic-local';

  async extractFromText(
    scrubbedText: string,
    accounts: AiAccountContext[],
    baseCurrency: string,
  ): Promise<AiExtractionResult> {
    const clauses = scrubbedText
      .split(/(?:,|\band\b|;|\n)+/i)
      .map((c) => c.trim())
      .filter((c) => c.length >= 4);

    const bankAcc =
      accounts.find((a) => a.type === AccountType.BANK) ?? accounts[0];
    const cashAcc =
      accounts.find((a) => a.type === AccountType.CASH_WALLET) ?? bankAcc;
    const gigIncomeAcc =
      accounts.find(
        (a) => a.type === AccountType.INCOME_SOURCE && a.name.toLowerCase().includes('gig'),
      ) ?? accounts.find((a) => a.type === AccountType.INCOME_SOURCE) ?? bankAcc;
    const salaryAcc =
      accounts.find(
        (a) => a.type === AccountType.INCOME_SOURCE && a.name.toLowerCase().includes('salary'),
      ) ?? gigIncomeAcc;
    const rentExpAcc =
      accounts.find(
        (a) => a.type === AccountType.EXPENSE_CATEGORY && a.lifeBucket === LifeBucket.FIXED_OBLIGATION,
      ) ?? accounts.find((a) => a.type === AccountType.EXPENSE_CATEGORY) ?? bankAcc;
    const needsAcc =
      accounts.find(
        (a) => a.type === AccountType.EXPENSE_CATEGORY && a.lifeBucket === LifeBucket.NEEDS,
      ) ?? rentExpAcc;
    const wantsAcc =
      accounts.find(
        (a) => a.type === AccountType.EXPENSE_CATEGORY && a.lifeBucket === LifeBucket.WANTS,
      ) ?? needsAcc;
    const leakAcc =
      accounts.find(
        (a) => a.type === AccountType.EXPENSE_CATEGORY && a.lifeBucket === LifeBucket.LEAKAGE_IMPULSE,
      ) ?? wantsAcc;
    const carFundAcc =
      accounts.find(
        (a) => a.type === AccountType.GOAL_SINKING_FUND && a.name.toLowerCase().includes('car'),
      ) ?? accounts.find((a) => a.type === AccountType.GOAL_SINKING_FUND) ?? bankAcc;
    const investAcc =
      accounts.find((a) => a.type === AccountType.INVESTMENT) ?? bankAcc;

    const flows: RawExtractedFlow[] = [];

    for (const clause of clauses) {
      const amountMatch = clause.match(
        /(?:(NGN|USD|EUR|GBP|₦|\$|€|£)\s*)?(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(k|m)?(?:\s*(NGN|USD|EUR|GBP))?/i,
      );
      if (!amountMatch) {
        continue;
      }

      const rawNum = Number(amountMatch[2].replace(/,/g, ''));
      if (!Number.isFinite(rawNum) || rawNum <= 0) {
        continue;
      }
      const multiplier =
        amountMatch[3]?.toLowerCase() === 'k'
          ? 1000
          : amountMatch[3]?.toLowerCase() === 'm'
            ? 1_000_000
            : 1;
      const amount = (rawNum * multiplier).toFixed(2);
      const currencyToken = (amountMatch[1] || amountMatch[4] || '').toUpperCase();
      const currency =
        currencyToken === '$' || currencyToken === 'USD'
          ? 'USD'
          : currencyToken === '€' || currencyToken === 'EUR'
            ? 'EUR'
            : currencyToken === '£' || currencyToken === 'GBP'
              ? 'GBP'
              : currencyToken === '₦' || currencyToken === 'NGN'
                ? 'NGN'
                : baseCurrency;

      const lower = clause.toLowerCase();
      let debitAccountId = needsAcc.id;
      let creditAccountId = bankAcc.id;
      let lifeBucket: LifeBucket | null = LifeBucket.NEEDS;
      let rationale = 'Classified as essential spending from bank account.';
      let confidence = 0.82;

      if (/(withdrew|withdraw|atm|cash out)/i.test(lower)) {
        debitAccountId = cashAcc.id;
        creditAccountId = bankAcc.id;
        lifeBucket = LifeBucket.TRANSFER;
        rationale = 'ATM/Cash withdrawal mapped as Bank -> Cash Wallet transfer.';
        confidence = 0.94;
      } else if (/(client|gig|freelance|invoice|paid me|credited|received|salary)/i.test(lower)) {
        debitAccountId = bankAcc.id;
        creditAccountId = /salary/i.test(lower) ? salaryAcc.id : gigIncomeAcc.id;
        lifeBucket = LifeBucket.INCOME;
        rationale = 'Inflow detected and routed to bank + income account.';
        confidence = 0.92;
      } else if (/(invest|etf|stock|crypto|mutual|treasury)/i.test(lower)) {
        debitAccountId = investAcc.id;
        creditAccountId = bankAcc.id;
        lifeBucket = LifeBucket.INVESTMENT;
        rationale = 'Investment allocation mapped as asset transfer.';
        confidence = 0.9;
      } else if (/(car fund|save for car|car goal)/i.test(lower)) {
        debitAccountId = carFundAcc.id;
        creditAccountId = bankAcc.id;
        lifeBucket = LifeBucket.GOAL_FUND;
        rationale = 'Goal funding mapped to Car Goal Sinking Fund.';
        confidence = 0.91;
      } else if (/(rent|electricity|power|internet|wifi|water|bill)/i.test(lower)) {
        debitAccountId = rentExpAcc.id;
        creditAccountId = bankAcc.id;
        lifeBucket = LifeBucket.FIXED_OBLIGATION;
        rationale = 'Fixed living obligation detected.';
        confidence = 0.89;
      } else if (/(delivery|shawarma|uber|bolt|impulse|snack|drinks|club|bet)/i.test(lower)) {
        debitAccountId = leakAcc.id;
        creditAccountId = /cash/i.test(lower) ? cashAcc.id : bankAcc.id;
        lifeBucket = LifeBucket.LEAKAGE_IMPULSE;
        rationale = 'Flagged as discretionary/potential leakage spend.';
        confidence = 0.86;
      } else if (/cash/i.test(lower)) {
        creditAccountId = cashAcc.id;
        rationale = 'Paid with physical cash from Cash Wallet.';
      }

      flows.push({
        description: clause.slice(0, 140),
        amount,
        currency,
        debitAccountId,
        creditAccountId,
        lifeBucket,
        confidence,
        rationale,
      });
    }

    const overallConfidence =
      flows.length > 0
        ? Number((flows.reduce((s, f) => s + f.confidence, 0) / flows.length).toFixed(2))
        : 0.4;

    return {
      provider: this.name,
      overallConfidence,
      flows,
    };
  }

  async extractFromImage(
    _base64Data: string,
    _mimeType: string,
    optionalHint: string | undefined,
    accounts: AiAccountContext[],
    baseCurrency: string,
  ): Promise<AiExtractionResult> {
    if (optionalHint && optionalHint.trim().length > 0) {
      return this.extractFromText(optionalHint, accounts, baseCurrency);
    }
    return {
      provider: this.name,
      overallConfidence: 0.4,
      flows: [],
    };
  }
}
