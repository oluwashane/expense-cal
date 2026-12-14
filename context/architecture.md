# ExpenseCal — Architecture

## System Boundaries

- **Ledger Core (`apps/api/src/ledger`):** Enforces double-entry balance invariants inside ACID PostgreSQL transactions (`DataSource.transaction`). All monetary amounts are stored as `BIGINT` minor units (`string` in JS/TS TypeORM bigint columns, converted via `BigInt` for arithmetic).
- **Accounts & Wallets (`apps/api/src/accounts`):** Supports `BANK`, `CASH_WALLET`, `CREDIT_CARD`, `INVESTMENT`, `GOAL_SINKING_FUND`, `INCOME_SOURCE`, and `EXPENSE_CATEGORY` accounts with normal balance semantics (`DEBIT` for assets/expenses, `CREDIT` for liabilities/income).
- **FX Rate Service (`apps/api/src/fx`):** Stores dated FX rate snapshots (`fromCurrency`, `toCurrency`, `rateScaled` using 6-decimal fixed-point precision `1_000_000`) so historical base-currency reporting never drifts.
- **Auth (`apps/api/src/auth`):** Argon2/scrypt password hashing, short-lived JWT access tokens + hashed rotating refresh tokens persisted in PostgreSQL.
- **AI Gateway (`apps/api/src/ai`, Phase 3+):** Provider-agnostic adapter supporting Gemini, OpenAI, and Anthropic, backed by BullMQ/Redis async workers and strict Zod schema validation.
