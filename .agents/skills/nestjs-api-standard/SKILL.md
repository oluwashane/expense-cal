---
name: nestjs-api-standard
description: Build, refactor, or review NestJS backend modules in apps/api, including controllers, DTO validation, services, TypeORM repositories, JWT/role/entitlement guards, and BullMQ Exam Brain workers.
---

# NestJS API Standard (`apps/api`)

Apply the rules relevant to the touched backend boundary. Ground every entity column, relation, DTO field, and decorator against the real files in `apps/api/src/` before editing.

## Module & Directory Conventions

- Domain modules live under `apps/api/src/domain/<domain>/` (`*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts`, `dto/`, `entities/`).
- Shared infrastructure lives under `apps/api/src/common/` (`BaseEntity`, `@CurrentUser()`, `@Roles()`, `ResponseInterceptor`, `GlobalExceptionFilter`).
- Auth strategies and guards live under `apps/api/src/auth/`.
- Cross-app enums and DTO contracts shared with `apps/app-web` belong in `libs/shared` (`@passforge/shared`).

## Entitlement & Auth Rules

- **Protect routes by default:** Apply JWT, `@Roles()`, and `EntitlementGuard` explicitly; mark unauthenticated endpoints (`@Public()` for `/exams/:examSlug` funnel, diagnostic, and HMAC-verified Lemon Squeezy webhooks) intentionally and scope their returned fields tightly.
- **Strict user & entitlement isolation:** Every paid learner query, drill session, simulator attempt, and signed PDF download must scope by `@CurrentUser().id` and verify an active `UserExamEntitlement` (and tier flag for Bump/OTO assets). Never trust client-supplied `userId` or entitlement flags in body payloads.
- **Soft-deleted / retired item guards:** When querying active question banks or study artifacts, exclude `RETIRED` or unpublished items unless the caller is an `ADMIN` inspecting Brain health.
- **Secret & sensitive field hygiene:** Never return `passwordHash`, reset/verification tokens, refresh secrets, or raw provider credentials in controller responses.

## Controllers, DTOs & Services

- **Controllers** own HTTP routing, status codes, guard declarations, and parameter extraction (`@Body()`, `@Param()`, `@Query()`). Keep business rules and TypeORM queries out of controllers.
- **DTOs** validate every request payload using `class-validator` / `class-transformer` decorators compatible with the global `ValidationPipe` (`whitelist: true, transform: true`). Notice custom pipes must check `ArgumentMetadata.type === 'body'` before validating so `@Param()` values are not misvalidated.
- **Services & Repositories** own business rules, multi-step database transactions, domain event emission (`@nestjs/event-emitter` / BullMQ), and domain exceptions. Throw standard NestJS HTTP or `src/common/errors/` exceptions rather than leaking raw PostgreSQL constraint errors.

## Verification

Run `npm run agent:lint` for changed-file lint and `apps/api` TypeScript checks, plus focused Jest specs (`npx nx test api --testPathPattern=<name>`) when domain logic changes.
