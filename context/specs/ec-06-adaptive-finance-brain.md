# Task: Phase 6 — Adaptive Finance Brain (Cognitive Loop, Critic Gate & Feedback Learning)

- **Status:** `completed`
- **Classification:** `feature-grade`

## Objective
Turn ExpenseCal into an **adaptive Finance Brain** that continuously learns from every ledger movement, gig payout, cash withdrawal, and user decision — automatically updating a quantitative behavioral profile (`brain_profiles`), emitting Critic-verified proactive **Brain Signals** (`brain_signals`), and adapting future recommendations based on what the user accepts or dismisses.

## Current Behavior & Codebase Anchors
- Backend:
  - `apps/api/src/domain/analytics/operator.service.ts` — stateful AI operator with persistent `ai_messages` and `ai_memories`.
  - `apps/api/src/domain/analytics/analytics.service.ts` — deterministic leakage & goal opportunity-cost math.
  - `apps/api/src/domain/ledger/ledger.service.ts` — atomic double-entry posting and cash reconciliation.
- Frontend:
  - `apps/app-web/src/features/workspace/` — zero-form AI Command Stream + Live State & Memory Rail at `/dashboard`.
- Key gap: The system currently only reacts when the user sends a prompt. It does not maintain a quantitative adaptive baseline profile, proactively emit verified signals as money moves, or learn from Accept/Dismiss feedback loops.

## Scope & Deliverables
1. **Database / Migrations (`Phase6FinanceBrain`):**
   - `brain_profiles` table (`id`, `user_id` UNIQUE, `baseline_daily_burn_minor` `BIGINT`, `average_inflow_minor` `BIGINT`, `post_gig_spike_pct`, `cash_reconcile_hours`, `signals_accepted`, `signals_dismissed`, `last_synthesized_at`, `updated_at`).
   - `brain_signals` table (`id`, `user_id`, `signal_type`, `severity`, `title`, `explanation`, `evidence_json`, `suggested_actions_json`, `critic_verified`, `status` `ACTIVE | ACCEPTED | DISMISSED`, `dedupe_key`, `created_at`, `resolved_at`).
2. **API & Shared Contracts (`apps/api/src/domain/brain/` + `libs/shared`):**
   - Add `BrainSignalType` (`CASH_RECONCILE_DUE`, `BUDGET_PACE_RISK`, `POST_GIG_SPIKE`, `LEAKAGE_DRIFT`, `GOAL_ACCELERATION`), `BrainSignalSeverity` (`INFO`, `WARNING`, `CRITICAL`), and `BrainSignalStatus` (`ACTIVE`, `ACCEPTED`, `DISMISSED`) to `@expense-cal/shared`.
   - `BrainCriticService`: Independent deterministic verifier that checks every candidate signal's numbers and suggested `AgentToolRegistry` actions against PostgreSQL before persistence (zero hallucination).
   - `FinanceBrainService`:
     - `synthesize(userId)` — computes updated `brain_profiles` baselines from the ledger, evaluates proactive triggers (unreconciled cash balance, budget pace >75%/90%, post-gig spend spike >15%, leakage drift, goal acceleration opportunities), passes candidates through `BrainCriticService`, deduplicates, and persists verified `brain_signals`.
     - `acceptSignal(userId, signalId)` — executes the signal's verified `suggestedActions` via `OperatorService.executeActions`, increments `signalsAccepted`, and stores an adaptive preference memory in `ai_memories`.
     - `dismissSignal(userId, signalId)` — marks `DISMISSED`, increments `signalsDismissed`, and records a preference so the Brain adapts.
   - Endpoints (`JwtAuthGuard` + `@CurrentUser().userId` scoped):
     - `GET /api/v1/brain/state` (returns `profile` + active `signals`)
     - `POST /api/v1/brain/synthesize` (triggers an immediate Brain cycle)
     - `POST /api/v1/brain/signals/:id/accept`
     - `POST /api/v1/brain/signals/:id/dismiss`
3. **Frontend UI & State (`apps/app-web/src/features/workspace/`):**
   - Add a **Brain** tab (and live active signal badge) in `LiveStateRail.tsx` showing:
     - Learned Adaptive Profile metrics (baseline daily burn, accepted/dismissed learning count, **Run Brain Cycle** button).
     - Active Critic-verified **Brain Signals** with 1-click **Accept & Execute** / **Dismiss** actions that invalidate all ledger/budget/goal/memory caches.

## Preserved Contracts & Exclusions
- Preserved: All existing ledger, budget, gig, goal, AI capture, and operator contracts remain intact.
- Excluded: External push notifications / SMS webhooks (deferred until mobile PWA push setup).

## Verification Criteria
- [ ] `npm run db:migrate` applies `Phase6FinanceBrain` cleanly against PostgreSQL.
- [ ] `npm run agent:lint` passes with `0` errors across all workspaces.
- [ ] Jest unit tests verify `BrainCriticService` rejects unverified/invalid actions and `FinanceBrainService` adapts profile counters on accept/dismiss.
- [ ] Every `.tsx` file remains strictly `<180 lines` with zero raw hex/Tailwind color leaks.
- [ ] `review-implementation` passes before marking complete.
