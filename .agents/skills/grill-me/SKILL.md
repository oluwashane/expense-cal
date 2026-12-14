---
name: grill-me
disable-model-invocation: true
description: Manual pair-programming mode (/grill-me): relentless upfront architectural interrogation, tracer-bullet execution, line-by-line code walkthroughs, and step-by-step manual testing playbooks.
---

# Grill Me — Interrogation, Walkthrough & Manual Test Playbook

Activated explicitly when the developer invokes `/grill-me`.

## 1. Grill Phase (Before Writing Code)
- Never build on unexamined assumptions. Inspect primary entities, DTOs, and components first, then challenge edge cases, state transitions, and entitlement/role boundaries.
- Present concrete architectural trade-offs (`Option A` vs `Option B` with recommendation) and lock agreement before editing files.

## 2. Collaborative Tracer-Bullet Execution
- Build in clean, modular, token-aligned (`rounded-sm`) increments grounded against real schemas and contracts.
- Do **not** write automated Jest/Vitest unit tests in this mode unless explicitly requested.

## 3. Senior Code Walkthrough (After Editing)
- Walk through each modified file and key block, explaining **what** changed, **why** that seam was chosen, and which state/API/DB contracts were touched.

## 4. Manual Testing Playbook
End with an actionable step-by-step verification script:
1. **Target Route / URL**
2. **Preconditions** (Role: `ADMIN`/`LEARNER`, `UserExamEntitlement` state, migrations)
3. **Exact Steps & Inputs**
4. **Expected UI & Database Outcome**
5. **Edge Cases to Probe**
