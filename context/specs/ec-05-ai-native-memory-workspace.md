# Task: Phase 5 — AI-Native Zero-Form Financial Workspace & Persistent Memory

- **Status:** `completed`
- **Classification:** `feature-grade`

## Objective
Transform ExpenseCal from a manual-form dashboard into an **AI-native, zero-form financial operating system**. All accounts, categories, budgets, gigs, goals, cash reconciliations, and double-entry ledger transactions are created and updated by the AI Financial Operator through schema-validated tools and persisted in PostgreSQL, while the system continuously builds persistent **Financial Memory** (`ai_memories`) and **Conversation History** (`ai_messages`) from real usage.

## Current Behavior & Codebase Anchors
- Backend:
  - `apps/api/src/domain/analytics/operator.service.ts` — stateless single-turn operator with 8 closed tools (`createAccount`, `postTransaction`, `reconcileCash`, `createBudget`, `createGoal`, `contributeGoal`, `createGig`, `markGigPaid`).
  - `apps/api/src/domain/ai/ai-gateway.service.ts` — multimodal text/receipt extraction with PII scrubbing.
  - `apps/api/src/domain/accounts/accounts.service.ts` — seeds 12 hardcoded starter accounts on registration.
- Frontend:
  - `apps/app-web/src/features/{dashboard,budgets,gigs,goals}/` — currently form-first pages with manual `QuickPostForm`, `BudgetForm`, `GigForm`, `GoalForm`, `CashReconcileCard`.
- Key gap: The AI operator has no persistent conversation history or long-term financial memory, and the UI still centers around manual data-entry forms instead of an AI-first command workspace backed by live read-only database views.

## Scope & Deliverables
1. **Database / Migrations (`Phase5AiMemory`):**
   - `ai_messages` table (`id`, `user_id`, `role`, `content`, `provider`, `citations_json`, `planned_actions_json`, `receipts_json`, `created_at`).
   - `ai_memories` table (`id`, `user_id`, `category`, `fact`, `confidence`, `source_message_id`, `is_active`, `created_at`, `updated_at`).
2. **API & Shared Contracts (`apps/api/src/domain/analytics/` + `libs/shared`):**
   - Add `MemoryCategory` enum (`INCOME_PATTERN`, `OBLIGATION`, `GOAL`, `BUDGET_RULE`, `LEAKAGE_HABIT`, `PREFERENCE`, `FACT`) to `@expense-cal/shared`.
   - Upgrade `OperatorService`:
     - Loads last 20 `ai_messages` + all active `ai_memories` + live PostgreSQL ground truth on every turn.
     - Persists every user message, AI response, citations, action plans, and execution receipts into `ai_messages`.
     - Extracts and saves durable financial facts into `ai_memories` automatically (deduplicated per user).
     - Supports multi-action turns (e.g., creating an account + budget + goal + posting a transaction in one command) with strict PostgreSQL & double-entry verification.
   - New endpoints (all `JwtAuthGuard` + `@CurrentUser().userId` scoped):
     - `GET /api/v1/analytics/chat` — returns persistent conversation history.
     - `GET /api/v1/analytics/memory` — returns active learned `ai_memories`.
     - `DELETE /api/v1/analytics/memory/:id` — lets the user forget/deactivate a specific memory.
3. **Frontend UI & State (`apps/app-web/src/features/workspace/`):**
   - Replace the manual-form `/dashboard` experience with a **Unified AI-Native Workspace**:
     - **Left/Main Column:** Persistent **AI Financial Brain** stream (chat history, Text + Voice Note mic + Receipt/Bank-Alert image upload, `Autonomous` / `Confirm` mode toggle, 1-click plan execution, verified DB receipts, and ground-truth citations).
     - **Right Live State Rail:** Clean, zero-form live views (`Overview`, `Budgets`, `Goals & Gigs`, `Leakages`, `Memory`) that auto-refresh via TanStack Query whenever the AI writes to PostgreSQL, plus the ability to inspect or forget learned AI memories.
   - Simplify dashboard navigation in `_dashboard.tsx` so the AI Workspace at `/dashboard` is the primary home, while keeping `/capture`, `/intelligence`, `/budgets`, `/gigs`, `/goals` clean or streamlined without competing manual forms.

## Preserved Contracts & Exclusions
- Preserved: Immutable double-entry ledger invariants (`sum(DEBIT) === sum(CREDIT)`), `BIGINT` integer minor-unit storage, PII scrubbing, and all existing REST endpoints remain intact.
- Excluded: Vector embedding database (pgvector) — structured PostgreSQL `ai_memories` provides deterministic, inspectable, auditable memory with zero embedding hallucination for personal-scale finance.

## Verification Criteria
- [ ] `npm run db:migrate` applies `Phase5AiMemory` cleanly against PostgreSQL.
- [ ] `npm run agent:lint` passes cleanly (`0` type errors across all workspaces).
- [ ] Jest unit tests verify memory extraction, conversation persistence, and multi-action tool execution without hallucination.
- [ ] Every `.tsx` file remains strictly `<180 lines` with zero raw hex/Tailwind color leaks.
- [ ] `review-implementation` passes before marking complete.
