# Task: Phase 7 — Conversational Voice Companion & AI-Composed Adaptive Screens

- **Status:** `completed`
- **Classification:** `feature-grade`

## Objective
Turn ExpenseCal into a **Siri / Google Live-style Conversational Financial Companion** paired with **AI-Composed Adaptive Screens** persisted per user in PostgreSQL (`workspace_widgets`). New users start on a clean blank canvas with a calm voice-first companion that listens, **speaks back aloud**, guides them to uncover where their money is leaking and build savings from zero, and dynamically assembles a unique personal workspace in PostgreSQL — so User A and User B have completely different screens tailored to their real lives.

## Current Behavior & Codebase Anchors
- Backend:
  - `apps/api/src/domain/analytics/operator.service.ts` — stateful AI Financial Operator with 8 closed financial tools and persistent `ai_messages` / `ai_memories`.
  - `apps/api/src/domain/brain/finance-brain.service.ts` — adaptive baseline synthesis and Critic-verified `brain_signals`.
- Frontend:
  - `apps/app-web/src/features/workspace/components/AiWorkspaceContainer.tsx` — currently renders a fixed 5-tab `LiveStateRail` (`Brain`, `Ledger`, `Budgets`, `Goals`, `Memory`) identically for every user.
- Key gap: Every user currently sees the same static 5-tab layout. The AI cannot dynamically assemble, add, remove, or reorder screen widgets per user in PostgreSQL.

## Scope & Deliverables
1. **Database / Migrations (`Phase7AdaptiveScreens`):**
   - `workspace_widgets` table (`id`, `user_id`, `widget_type`, `title`, `col_span` `1 | 2`, `position`, `config_json`, `is_active`, `created_at`, `updated_at`).
2. **API & Shared Contracts (`apps/api/src/domain/workspace/` + `libs/shared`):**
   - Add `WorkspaceWidgetType` enum to `@expense-cal/shared`:
     `NET_WORTH_HERO`, `LEAKAGE_WATCH`, `BUDGET_PACE`, `GOAL_TRACKER`, `GIG_PIPELINE`, `CASH_WALLET`, `ACCOUNT_BALANCES`, `RECENT_JOURNAL`, `BRAIN_SIGNALS`, `MEMORY_BANK`.
   - `WorkspaceLayoutService`:
     - `listWidgets(userId)` — returns the user's ordered active `workspace_widgets` (empty array for a brand-new user → blank canvas!).
     - `addWidget(userId, dto)` — adds a validated widget (deduplicated by `widgetType` unless distinct config).
     - `removeWidget(userId, widgetIdOrType)` — removes/deactivates a widget from the user's screen.
     - `resetWorkspace(userId)` — clears the user's screen back to a blank canvas.
   - Extend `OperatorService`'s closed `AgentToolRegistry` with layout tools (`addWidget`, `removeWidget`, `resetWorkspace`) so any user prompt automatically builds AND updates their personal screen alongside creating budgets, goals, gigs, and ledger transactions!
   - Endpoints (`JwtAuthGuard` + `@CurrentUser().userId` scoped):
     - `GET /api/v1/workspace/widgets`
     - `DELETE /api/v1/workspace/widgets/:id`
     - `POST /api/v1/workspace/reset`
3. **Frontend UI & Voice Companion (`apps/app-web/src/features/workspace/`):**
   - **Two-Way Voice Companion (`useVoiceCompanion` hook):**
     - Combines live `useVoiceInput` (SpeechRecognition + MediaRecorder fallback) with **Spoken Replies (`window.speechSynthesis`)** so the companion talks back naturally like Siri / Google Live (with a 1-click **Voice Reply On/Off** toggle and instant Stop Speaking control).
     - Guided companion coaching responses: when a user shares they have zero savings or untracked money, the companion asks focused, encouraging follow-up questions while immediately building their savings & leakage widgets.
   - **Adaptive Screen Canvas (`AdaptiveCanvas.tsx`):**
     - When `widgets.length === 0`: renders a **clean Blank Canvas** centered around the Voice Companion & AI prompt bar (*"Tell me what's going on with your money — I'll listen, help you spot the leaks, and build your personal screen live."*).
     - As soon as the AI adds widgets (1 or more): transitions cleanly into the **Companion Stream + Personalized Dynamic Grid**, rendering ONLY the exact widgets persisted in PostgreSQL for that user via a closed `WIDGET_REGISTRY` (`<180 lines` per file, semantic Tailwind v4 tokens ONLY).
     - Each widget card supports a subtle dismiss (`×`) button or can be added/removed by talking to the companion.

## Preserved Contracts & Exclusions
- Preserved: All existing ledger, budgets, gigs, goals, AI capture, leakage analytics, and Finance Brain APIs remain intact.
- Excluded: Arbitrary AI-generated raw JSX/HTML injection (`dangerouslySetInnerHTML`) — strictly banned to guarantee security, zero hallucination, and design-system consistency.

## Verification Criteria
- [ ] `npm run db:migrate` applies `Phase7AdaptiveScreens` cleanly against PostgreSQL.
- [ ] `npm run agent:lint` passes with `0` errors across all workspaces.
- [ ] Jest unit tests verify User A and User B receive distinct persisted widget layouts when prompting different financial goals, and invalid widget types are rejected.
- [ ] Every `.tsx` file remains strictly `<180 lines` with zero raw hex/Tailwind color leaks.
- [ ] `review-implementation` passes before marking complete.
