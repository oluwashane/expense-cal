# ExpenseCal — Agent Instructions

AI-native, enterprise-grade personal finance, cashflow, gig-income, goal-planning, and financial leakage-intelligence platform built in an Nx monorepo.

## Workspace Topology

- `apps/api/` — NestJS 11 REST API (`src/auth/`, `src/accounts/`, `src/ledger/`, `src/fx/`, `src/gigs/`, `src/goals/`, `src/ai/`, `src/database/`), PostgreSQL + TypeORM (`synchronize: false`), BullMQ/Redis, Swagger at `/docs`.
- `apps/app-web/` — Vite 7 + React 19 + TanStack Router + TanStack Query + Tailwind CSS v4 responsive PWA.
- `libs/shared/` — Cross-app TypeScript contracts, integer minor-unit Money utilities, ISO-4217 currency definitions, and domain enums (`@expense-cal/shared`).

## Context Pointers

- [`context/project-overview.md`](context/project-overview.md) — Product vision, double-entry mental model, gig/cash/rent/investment/goal tracking, and leakage intelligence.
- [`context/architecture.md`](context/architecture.md) — Immutable double-entry ledger invariants, multi-currency FX snapshots, provider-agnostic AI gateway, and security boundaries.

## Non-Negotiables

1. **Double-Entry Ledger Invariant:** Every posted `LedgerTransaction` MUST balance to zero (`sum(DEBIT) === sum(CREDIT)`) in both transaction currency and base reporting currency. Never mutate posted balances directly; use compensating/reversal entries.
2. **Zero Floating-Point Money:** Store all monetary values as `BIGINT` integer minor units (kobo/cents) with explicit ISO-4217 currency codes.
3. **Deterministic Math, Grounded AI:** Never let an LLM perform financial arithmetic. All totals, balances, leakage metrics, and goal timelines must be computed deterministically from the ledger.
4. **Database Migrations:** Keep `synchronize: false`. Any entity column or relation change requires an explicit TypeORM migration (`npm run db:migrate`).
5. **UI Craft:** Crisp Pure White (`#FFFFFF`) + Stark Black (`#09090B`) + Cobalt Blue (`#1D4ED8`) visual identity, `IBM Plex Sans` + `IBM Plex Mono` (`tabular-nums` for all monetary values and numbers), `rounded-sm` surfaces, zero visual clutter.
6. **Feature Colocation:** Keep frontend domain code inside `apps/app-web/src/features/<feature>/`.
