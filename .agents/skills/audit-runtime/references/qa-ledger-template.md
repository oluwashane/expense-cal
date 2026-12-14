# QA Bug Ledger & Triage Protocol

Use this template and protocol when running a multi-flow bug hunt or remediating logged QA findings. Default durable location: `context/qa/<YYYY-MM-DD>-e2e-bug-ledger.md` (or update the active ledger if one already exists).

## Golden Rule: Separate Hunting From Fixing

- **During a Bug Hunt:** Stay **100% read-only on application source code**. Do not pause mid-journey to edit files or restart servers unless an environment crash blocks the entire suite. Log every confirmed defect into the ledger with reproduction evidence first so the user gets a complete picture.
- **During Triage & Fix:** Work through approved `open` ledger items in focused batches using `diagnosing-bugs` (reproduce red → fix root cause → verify green → `npm run agent:lint`), then update only the item's `Status` and `Resolution / Verification` fields.

## Severity & Failure Classes

| Severity | Definition |
| :--- | :--- |
| `blocker` | Core user journey cannot complete, crash/white-screen, unpaid entitlement bypass, auth/webhook bypass, unverified AI publication, or failed DB write |
| `major` | Feature completes with wrong data/calculation, broken reload persistence, unhandled 4xx/5xx error, or missing role action |
| `moderate` | Validation gap, stale query cache requiring manual refresh, mobile overflow, or recoverable workflow friction |
| `minor` | Visual/token violation (`rounded-xl`, raw hex/Tailwind color, decorative icon slop), copy typo, or minor layout polish |

**Failure classes:** `functional` | `auth-role` | `entitlement-isolation` | `validation` | `cache-sync` | `ux-ui` | `console-network`

**Statuses:** `open` | `fixed` | `contested` (intentional per code/spec, cite evidence) | `needs-decision` (product policy ambiguity) | `blocked`

---

## Ledger Markdown Template

```markdown
# PassForge E2E QA Bug Ledger — <YYYY-MM-DD>

- **Scope:** <Full App | Journey Slice>
- **Environment:** Local (`api` `:5000`, `app-web` `:3001`, PostgreSQL `:5432`, Redis `:6379`)
- **Git Branch / Commit:** `<branch>@<short-sha>`
- **Overall Verdict:** `PASS | PARTIAL | FAIL | BLOCKED`

## Journey Coverage Matrix

| Journey | Roles Exercised | Checkpoints | Status | Bugs Logged |
| :--- | :--- | :--- | :--- | :--- |
| J1. Exam Diagnostic Funnel | Public / Learner | `/exams/tx-real-estate` | `PASS / FAIL / PARTIAL` | `BUG-001` |

## Test Actors Used (No Raw Secrets)

| Role | Identifier / Email | Exam Entitlement | Provisioned Via |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin@passforge.internal` | *(Operator Root)* | `npm run seed` |
| `LEARNER` | `<email>` | `tx-real-estate` (`CORE`) | Signed test webhook |

---

## Logged Findings

### BUG-001: <Short Concrete Defect Title>
- **Status:** `open`
- **Severity:** `blocker | major | moderate | minor`
- **Class:** `functional | auth-role | entitlement-isolation | validation | cache-sync | ux-ui | console-network`
- **Actor & Route:** `<Role>` on `<URL path>` (API: `<METHOD /path>`)
- **Steps to Reproduce:**
  1. ...
  2. ...
- **Expected:** ...
- **Actual:** ...
- **Evidence:** Console error / HTTP status & response snippet / DB state / screenshot reference (redacting all tokens and passwords).
- **Suspected Root Cause (Optional Read-Only Pointer):** `apps/.../file.ts:line`
- **Resolution / Verification:** *(Populated only during authorized Triage & Fix)*
```
