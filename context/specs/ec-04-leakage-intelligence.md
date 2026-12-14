# Task: Phase 4 — Leakage Intelligence Center & Agentic AI Financial Operator

- **Status:** `completed`
- **Classification:** `feature-grade`

## Objective
Give the user a deterministic, ledger-backed **Leakage Intelligence Center** and an **Agentic AI Financial Operator** that has full, schema-validated tool control to **create accounts, budgets, gigs, goals, transfers, and cash reconciliations** on the user's behalf — while eliminating hallucination through closed tool registries, PostgreSQL entity verification, deterministic integer math, and cited execution receipts.

## Current Behavior & Codebase Anchors
- Backend:
  - `apps/api/src/domain/ledger/ledger.service.ts` — owns posted `LedgerTransactionEntity` / `LedgerEntryEntity`, Net Worth, and Cash Wallet reconciliation.
  - `apps/api/src/domain/budgets/budgets.service.ts` — computes ledger-derived monthly spend and burn-rate pace.
  - `apps/api/src/domain/gigs/gigs.service.ts` — tracks paid gigs (`paidAt`) and auto-split rules.
  - `apps/api/src/domain/goals/goals.service.ts` — tracks goal targets, current balances, and required monthly savings.
  - `apps/api/src/domain/ai/ai-gateway.service.ts` — provider-agnostic Gemini / OpenAI / Anthropic adapter with PII scrubbing and deterministic fallback.
- Frontend:
  - `apps/app-web/src/routes/_dashboard.tsx` — authenticated layout navigation (`Ledger`, `AI Capture`, `Budgets`, `Gigs`, `Goals`).
  - `apps/app-web/src/queries/` — TanStack Query hooks backed by `src/utils/request.ts`.
- Key gap: Users can log transactions, budgets, gigs, and goals, but there is no cross-domain analytics engine that correlates leakages, post-gig burn spikes, cash gaps, and goal timeline delays or answers natural-language financial questions with ledger citations.

## Scope & Deliverables
1. **Database / Migrations:**
   - New migration `Phase4LeakageReports` adding `leakage_reports` table (`id`, `user_id`, `period_days`, `summary`, `metrics_json`, `findings_json`, `provider`, `created_at`) to persist generated leakage audits.
2. **API & Shared Contracts (`apps/api/src/domain/analytics/` + `libs/shared`):**
   - `GET /api/v1/analytics/leakage-summary?days=30` — Deterministic SQL/domain computation returning:
     - `microSpendLeaks` (clusters of frequent small debits below configurable threshold, total impact, % of net inflow)
     - `untrackedCashGapMinor` (total posted `RECONCILIATION` / `LEAKAGE_IMPULSE` cash leakage + days since last cash reconciliation)
     - `postGigSpendSpike` (compares 7-day average daily spend after each paid gig vs. baseline daily spend)
     - `goalOpportunityCosts` (maps detected monthly leakage directly to weeks/months saved on each active Goal if cut by 50%)
   - `POST /api/v1/analytics/audit` — Generates & persists a grounded Leakage Audit report (runs deterministic metrics first, then calls `AiGatewayService` to narrate concrete recommendations citing exact figures).
   - `POST /api/v1/analytics/operator/command` — **Agentic AI Financial Operator** (`{ prompt: string, executionMode: 'CONFIRM' | 'AUTONOMOUS' }`):
     - Reads live Net Worth, Accounts, Budgets, Goals, Gigs, and Leakage Summary deterministically.
     - Plans one or more typed actions from the closed `AgentToolRegistry` (`createAccount`, `postTransaction`, `reconcileCash`, `createBudget`, `createGoal`, `contributeGoal`, `createGig`, `markGigPaid`).
     - Validates every argument against PostgreSQL & Zod/DTO rules (zero hallucinated account IDs or math).
     - In `AUTONOMOUS` mode, executes validated tools immediately and returns grounded execution receipts + citations; in `CONFIRM` mode, returns the validated Action Plan for 1-click execution via `POST /api/v1/analytics/operator/execute`.
   - All endpoints protected by `JwtAuthGuard` and strictly scoped to `@CurrentUser().userId`.
3. **Frontend UI & State (`apps/app-web/src/features/intelligence/` + `/intelligence` route):**
   - Add `Intelligence` tab to `src/routes/_dashboard.tsx` and route `src/routes/_dashboard/intelligence.tsx` with resilient Zod search param `days` (`30 | 60 | 90`, `stripSearchParams`).
   - Modular `<180 line` components using semantic Tailwind v4 tokens (`bg-card`, `border-border`, `bg-destructive/10`, `bg-warning/10`, `bg-success/10`, `font-mono tabular-nums`):
     - `LeakageMetricsStrip.tsx` (Total Monthly Leakage, Micro-Spend Drain, Post-Gig Spike %, Cash Leak Total)
     - `GoalOpportunityCostCard.tsx` (Shows each Goal and exact months saved if leakage is cut by 50%)
     - `GroundedAdvisorPanel.tsx` (React Hook Form + Zod Q&A input + cited response + "Generate Leakage Audit" action)
   - Export via `src/features/intelligence/index.ts` barrel only.

## Preserved Contracts & Exclusions
- Preserved: Existing `/api/v1/ledger/*`, `/api/v1/budgets/*`, `/api/v1/gigs/*`, `/api/v1/goals/*`, and `/api/v1/ai/*` contracts remain unchanged.
- Excluded: Automated scheduled cron/BullMQ email digests and bank open-banking OAuth sync (deferred to Phase 5).

## Verification Criteria
- [ ] `npm run db:migrate` applies `Phase4LeakageReports` cleanly against PostgreSQL.
- [ ] `npm run agent:lint` passes cleanly (`0` type errors across `libs/shared`, `apps/api`, `apps/app-web`).
- [ ] Unit tests verify deterministic leakage math (micro-spend clustering, post-gig spike ratio, goal months-saved calculation) with zero floating-point drift.
- [ ] All `/api/v1/analytics/*` endpoints enforce `JwtAuthGuard` and `userId` scoping.
- [ ] `review-implementation` passes with zero critical/important findings.
