---
name: diagnosing-bugs
description: Root-cause debugging and recovery loop for broken features, runtime errors, regressions, flaky tests, slow queries, or stuck multi-attempt fix sessions.
---

# Diagnosing Bugs & Session Recovery

Never stack blind guesses onto broken code. First classify the failure mode, then run a tight reproduction loop to find the exact root cause. Redact secrets (`<REDACTED>`) in any captured logs or commands.

## Step 0: Failure-Mode Check (When Previous Fixes Failed)

If one or more fix attempts already failed, stop and classify before touching code:
1. **Mode 1 — Isolated Bug:** Specific error or regression in a valid architecture → run Phases 1–5 below.
2. **Mode 2 — Polluted Session:** Fixes are patching fixes and context is tangled → summarize what works, what failed, revert tangled edits cleanly, and restart from a clean baseline.
3. **Mode 3 — Wrong Assumption / Foundation:** Code runs against a misunderstood entity, API envelope, or product rule → name `Assumed vs. Reality`, confirm the corrected design with the user, then rebuild cleanly.

## Phase 1: Build a Tight Red Feedback Loop

Construct a fast, deterministic command that **goes red on the exact user-reported symptom** before forming theories:
- Focused Vitest/Jest test at the real call-site seam, curl/HTTP request against `apps/api`, TypeScript/build invocation, or browser reproduction.
- If you catch yourself guessing from code without a reproducible signal (or concrete stack trace + verified source path), stop and establish the signal first.

## Phase 2: Minimize & Trace Primary Sources

Shrink the reproduction to the load-bearing inputs, then trace the exact data path end-to-end (Route/Component → Query/API wrapper + `request.ts` envelope unwrapping → Controller/Pipe → Service/Repository entitlement & `examId`/`userId` filters → TypeORM Entity/Migration).

## Phase 3: Rank Falsifiable Hypotheses

List 2–4 ranked hypotheses with explicit predictions (`If X is the cause, then Y happens at file:line`). Verify using targeted inspection or `[DEBUG-<id>]`-prefixed probes (one variable at a time).

## Phase 4: Fix at the Root Cause & Lock Down

1. Fix the underlying defect (not a symptom fallback or `any` cast).
2. Add or extend a focused regression test at the smallest effective seam when durable regression risk exists.
3. Remove all `[DEBUG-...]` probes, re-run the Phase 1 loop to confirm green, and run `npm run agent:lint`.
