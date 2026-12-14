# Task: <Concise Feature or Change Title>

- **Status:** `proposed | approved | completed`
- **Classification:** `improvement | feature-grade`

## Objective
One short paragraph stating the user-visible outcome and why it matters.

## Current Behavior & Codebase Anchors
- Backend: `apps/api/src/domain/<module>/...`
- Frontend: `apps/app-web/src/features/<feature>/...`
- Key gap or constraint observed in source.

## Scope & Deliverables
1. **Database / Migrations:** (or `None`)
2. **API & Shared Contracts:** Endpoints, DTOs, `UserExamEntitlement` / role guards.
3. **Frontend UI & State:** Routes, search params, feature components, query invalidation.

## Preserved Contracts & Exclusions
- Preserved: existing behavior/endpoints that must remain untouched.
- Excluded: adjacent ideas intentionally left out of this task.

## Verification Criteria
- [ ] `npm run agent:lint` passes cleanly (`0` lint/type errors).
- [ ] Targeted Jest / Vitest checks or runtime API/UI checkpoints verified.
- [ ] Entitlement, webhook, and role boundaries confirmed.
