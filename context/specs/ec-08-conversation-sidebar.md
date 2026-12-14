# Task: Phase 8 — Conversations Sidebar (Multi-Thread History, New Chat & Delete)

- **Status:** `completed`
- **Classification:** `feature-grade`

## Objective
Add a clean, ChatGPT/Claude-style **Conversations Sidebar** to the ExpenseCal AI Workspace so users can start a fresh conversation anytime, switch between previous conversation threads, and delete any conversation cleanly from PostgreSQL — while preserving their verified double-entry financial ledger and adaptive workspace.

## Current Behavior & Codebase Anchors
- Backend:
  - `apps/api/src/domain/analytics/entities/ai-message.entity.ts` — flat `ai_messages` table scoped only by `user_id` (all messages live in one single endless thread).
  - `apps/api/src/domain/analytics/operator.service.ts` — loads all recent messages for `userId` without thread scoping.
- Frontend:
  - `apps/app-web/src/features/workspace/components/AiWorkspaceContainer.tsx` — renders `AiCommandStream` + `AdaptiveCanvas` with no conversation sidebar.
- Key gap: Users cannot start a new conversation thread, browse past threads, or delete a conversation to start fresh.

## Scope & Deliverables
1. **Database / Migrations (`Phase8Conversations`):**
   - `ai_conversations` table (`id`, `user_id`, `title`, `created_at`, `updated_at`).
   - Add nullable `conversation_id` (`uuid`, FK → `ai_conversations(id) ON DELETE CASCADE`) + index on `ai_messages`.
   - Backfill any existing `ai_messages` without a `conversation_id` into an initial default conversation per user so zero existing history is lost.
2. **API & Shared Contracts (`apps/api/src/domain/analytics/`):**
   - `GET /api/v1/analytics/conversations` — lists user's conversations ordered by `updatedAt DESC`.
   - `POST /api/v1/analytics/conversations` — creates a new empty conversation thread (optional `title`).
   - `DELETE /api/v1/analytics/conversations/:id` — deletes the conversation and cascades its `ai_messages` (scoped to `@CurrentUser().userId`).
   - Update `GET /api/v1/analytics/chat?conversationId=<uuid>` — returns messages for the selected conversation.
   - Update `POST /api/v1/analytics/operator/command` — accepts optional `conversationId`; if omitted, auto-creates a new conversation titled from the first prompt and returns `conversationId` in the response.
3. **Frontend UI & State (`apps/app-web/src/features/workspace/` + `/dashboard`):**
   - Add resilient URL search param `c` (`conversationId?: string`, `stripSearchParams`) to `src/routes/_dashboard/dashboard.tsx`.
   - Build modular `<180 line` `ConversationSidebar.tsx`:
     - **+ New Conversation** primary button.
     - Scrollable list of previous conversations (active highlight, relative timestamp, hover **Delete** icon button).
     - Collapsible toggle on mobile/smaller screens so the blank canvas stays calm and uncluttered.
   - Wire `ConversationSidebar` cleanly on the left of `AiWorkspaceContainer.tsx` with full TanStack Query cache invalidation on create/send/delete.

## Preserved Contracts & Exclusions
- Preserved: Deleting a conversation never deletes posted `ledger_transactions`, `budgets`, `goals`, or `gigs` (financial accounting remains immutable).
- Excluded: Conversation folder grouping or multi-user sharing.

## Verification Criteria
- [ ] `npm run db:migrate` applies `Phase8Conversations` cleanly (including safe backfill for existing messages).
- [ ] `npm run agent:lint` passes with `0` errors across all workspaces.
- [ ] Jest unit tests verify conversation auto-creation, thread-scoped history, and user-isolated deletion.
- [ ] Every `.tsx` file remains strictly `<180 lines` with zero raw hex/Tailwind color leaks.
