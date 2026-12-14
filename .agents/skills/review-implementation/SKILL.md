---
name: review-implementation
description: Review finished code or a branch diff against specs, acceptance criteria, security/entitlement boundaries, and repository standards without mutating files.
---

# Review Implementation

Report-only review of uncommitted changes, a commit, or a branch diff against requirements, architecture invariants, and defect risk classes. Never edit source files, mutate Git state, or invent artificial nitpicks.

## Review Scope & References

1. Inspect `AGENTS.md`, any governing spec in `context/specs/`, and the full intended diff (`git status`, `git diff`).
2. Load [`references/risk-classes.md`](references/risk-classes.md) for the standing defect-shape sweep across changed files and sibling callers.
3. When the diff touches authentication, role/entitlement guards, Lemon Squeezy webhooks, file uploads, PDF downloads, or public funnel endpoints, also load [`references/security-review.md`](references/security-review.md).
4. Check PassForge standards:
   - **Backend:** `UserExamEntitlement` & role isolation, HMAC webhook verification, applied migrations matching entities, DTO validation, source-grounded Critic gate enforcement.
   - **Frontend:** Semantic Tailwind v4 tokens (no raw hex/palette classes), `rounded-sm` geometry, `<180`-line modularity, `@/features/<feature>` barrel imports, resilient search-param schemas.
   - **Tests:** Focused regression coverage on real failure modes without brittle DOM-wording snapshots.

## Evidence & Finding Discipline

Establish a concrete trigger, code path (`file:line`), and impact before reporting any finding. Classify each finding's evidence state (`confirmed` vs `plausible` with the exact check needed to settle it) and severity:
- **Critical:** Broken requirement, unpaid entitlement bypass or data leak, auth/webhook bypass, unverified/hallucinated AI publication, missing DB migration, crash, or build/typecheck blocker.
- **Important:** Likely edge-case bug, missing error/empty state, unguarded blast radius, or standard violation (`rounded-xl`, raw Tailwind colors, monolithic file).
- **Minor:** Low-risk clarity or maintainability polish.

## Verdict Output

Lead with **`pass`**, **`pass-with-fixes`**, or **`fail`**, ordered findings (`file:line`, failure scenario, smallest credible fix), and any **unverified** runtime or test checks.
