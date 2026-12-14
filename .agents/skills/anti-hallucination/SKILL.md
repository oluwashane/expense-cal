---
name: anti-hallucination
description: Enforce zero-assumption grounding against real TypeORM entities, migrations, NestJS DTOs, endpoints, frontend API clients, and call-sites before writing or claiming code changes.
---

# Anti-Hallucination & Reality Grounding

If you have not read the authoritative source file in this workspace, you do not know its shape. Never guess column names, endpoint routes, response envelopes, or component props from memory.

## Grounding Lookup Order

| Question | Read This Primary Source |
| :--- | :--- |
| Does a DB column or relation exist? | `apps/api/src/domain/<domain>/entities/*.entity.ts` + `apps/api/src/database/migrations/` |
| Is the migration applied in DB? | Migration status / `npm run db:migrate` (a `.ts` file on disk does not alter PostgreSQL) |
| What does an endpoint accept/return? | `*.controller.ts`, `dto/*.dto.ts`, `*.service.ts`, and `ResponseInterceptor` |
| How does the frontend unwrap it? | `apps/app-web/src/api/*.ts`, `src/queries/*.ts`, and `src/utils/request.ts` |
| What props does a component accept? | The component file's `Props` interface and `@/components/ui/*` |

## Blast-Radius & Data Integrity Rules

1. **Trace all callers before changing a contract:** Search every reference across `apps/api`, `apps/app-web`, and `libs/shared` (including background cron/BullMQ Brain jobs) whenever modifying an entity, DTO, enum, or hook signature.
2. **Real domain data over static mocks:** Query the real backend domain tables (`exams`, `exam_domains`, `concept_nodes`, `question_items`, `user_exam_entitlements`, etc.) instead of hardcoding placeholder arrays. If an unauthenticated flow (such as `/exams/:examSlug` diagnostic) needs reference data, expose a bounded public context endpoint.
3. **Preserve relational FKs:** Persist foreign-key IDs (`examId`, `examDomainId`, `conceptNodeId`, `sourceAssetId`, `userId`) alongside any snapshot strings or JSONB citations.
4. **Verify before claiming:** Run `npm run agent:lint` (and targeted tests/migrations where applicable) and state unverified runtime gaps honestly instead of assuming success.
