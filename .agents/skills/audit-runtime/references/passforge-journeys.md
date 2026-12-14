# PassForge End-to-End Journeys & Local QA Guide

## 1. Local Environment Bootstrap

1. Ensure Docker PostgreSQL (`:5432`) and Redis (`:6379`) are running.
2. Run database migrations and seed launch exams (`tx-real-estate`, `nclex-rn`, `pmp`) + root `ADMIN`:
   ```bash
   npm run db:migrate
   npm run seed
   ```
3. Start local servers via `node tools/agent-scripts.mjs serve --detach` (`apps/api` on `:5000`, `apps/app-web` on `:3001`).
4. Stop agent-started servers when finished via `node tools/agent-scripts.mjs serve --stop`.

## 2. Core End-to-End Journeys

| ID | Journey | Routes / Endpoints | Key Verification Checkpoints |
| :--- | :--- | :--- | :--- |
| **J1** | **Exam Landing & 4-Question Diagnostic Funnel** | `/`, `/exams/$examSlug` | Public load without auth, dynamic `ExamDomain` options, 4-question diagnostic submission creates `DiagnosticSession`, renders Readiness Gap + 14-day plan preview + "Look Inside" preview, fires Meta Pixel events. |
| **J2** | **Lemon Squeezy Webhook & Entitlement Unlock** | `POST /api/billing/webhooks/lemonsqueezy`, `/checkout/success` | Invalid `X-Signature` returns `401/403`; valid signed `order_created` creates `User` + `UserExamEntitlement` idempotently (duplicate event ignored), logs `WebhookEventLog`, triggers magic link & Meta CAPI dispatch, and unlocks `/studio`. |
| **J3** | **Calm Cram Studio & Transparent Readiness Meter** | `/studio`, `/studio/$examSlug` | Unauthenticated or unentitled user is blocked (`403`/redirect); entitled learner sees domain mastery breakdown, Readiness Meter color semantics, and Top 3 ROI topics. |
| **J4** | **Adaptive Drill & Telemetry Capture** | `/studio/$examSlug/drill` | Serves published Critic-verified `QuestionItem`s, records `QuestionAttempt` (`confidenceLevel`, `timeSpentMs`, `flaggedConfusing`), renders citation-backed rationale, and updates Readiness Meter after page reload. |
| **J5** | **Timed Exam Simulator (Focus Mode)** | `/studio/$examSlug/simulator` | Gated on `hasOtoSimulator` entitlement; hides chrome, runs countdown timer + keyboard shortcuts (`1–4`, `F`, `Enter`), submits timed session, and renders post-exam domain breakdown. |
| **J6** | **Visual Cram PDF Vault** | `/studio/$examSlug/vault` | Returns signed downloads only for unlocked tiers (`CORE`, `BUMP_FLASHCARDS`, `OTO_SIMULATOR`); locked add-ons show upgrade CTA instead of leaking download URLs. |
| **J7** | **Operator Brain Console & Evolution Loop** | `/admin`, `/admin/exams/$examSlug` | Strictly guarded on `ADMIN` role (`LEARNER` gets `403`/redirect); upload `SourceAsset`, inspect Critic gate queue, trigger `brain:render-pdf` and `brain:evolve` jobs, verify retired items drop out of learner drills. |
