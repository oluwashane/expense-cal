---
name: audit-runtime
description: Run end-to-end UI and API bug hunts, verify running features across roles, document reproducible QA bug ledgers, or triage and fix logged QA issues.
---

# Audit Runtime & E2E Bug Hunt

Verify running features and multi-role user journeys across `apps/api` (`:5000`) and `apps/app-web` (`:3001`) through real Chrome interaction, authenticated HTTP requests, and database persistence checks.

## Choose Mode First

1. **Focused Feature Audit:** Spot-check a single newly built or modified endpoint/page; report verdict concisely in chat.
2. **E2E Bug Hunt (Read-Only on Code):** Systematically exercise one or more journeys from [`references/passforge-journeys.md`](references/passforge-journeys.md), keep application code **100% untouched**, and log all confirmed defects with evidence into `context/qa/<YYYY-MM-DD>-e2e-bug-ledger.md` using [`references/qa-ledger-template.md`](references/qa-ledger-template.md).
3. **QA Triage & Fix Batch:** Take approved `open` items from an existing QA ledger, reproduce and fix each via `diagnosing-bugs`, run `npm run agent:lint`, and update each item's status and verification proof in the ledger.

## 1. Automated Environment & Actor Bootstrap

The user does not need to pre-start servers or pre-create accounts:
- Follow [`references/passforge-journeys.md`](references/passforge-journeys.md) to check/start Docker `postgres` + `redis`, apply `npm run db:migrate` + `npm run seed`, and start `api` (`:5000`) + `app-web` (`:3001`) via `node tools/agent-scripts.mjs serve --detach`.
- Stop only agent-started servers at the end (`node tools/agent-scripts.mjs serve --stop`). Never run blind `taskkill /IM node.exe` or mutate non-local/production environments.
- Provision test `LEARNER` accounts via the diagnostic funnel + signed Lemon Squeezy test webhook (or seeded test learner) and use the seeded `ADMIN` for `/admin` Brain Console journeys.

## 2. What to Probe on Every Screen & Endpoint

Combine **real browser testing (`browser` subagent)** with **API & DB verification**:
- **UI & UX (`browser` subagent):** Form validation, disabled/loading submit states, empty/error states, URL search-param sync, mobile (`375px`) vs desktop (`1440px`) overflow, and PassForge Calm Cram Studio compliance (`rounded-sm`, semantic tokens, no raw hex/palette leaks).
- **Reload & Downstream Persistence:** Never mark a check `PASS` from a toast alone — reload the page and verify downstream views (e.g., Lemon Squeezy webhook unlocks `/studio` entitlement & PDF vault; drill attempts update the Readiness Meter and `QuestionAttempt` telemetry).
- **Console & Network Cleanliness:** Flag uncaught React render errors, failed `4xx`/`5xx` API calls, and broken response unwrapping.
- **API, Auth & Entitlement Boundaries:** Verify database state via `GET` / SQL checks, test unauthorized role redirects (`requireRoles`) and direct API `401`/`403` enforcement, confirm unpaid learners cannot access paid drills/PDFs, and verify webhook HMAC signature rejection on tampered payloads.

## 3. Reporting

Lead with **`PASS`**, **`PARTIAL`**, **`FAIL`**, or **`BLOCKED`**, summarize bug counts by severity (`blocker`, `major`, `moderate`, `minor`), link the saved QA ledger path, and confirm server cleanup status.
