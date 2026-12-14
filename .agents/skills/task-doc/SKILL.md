---
name: task-doc
description: Classify incoming feature or refactor work, downshift small fixes to immediate execution, or scope and author a bounded delivery task doc in context/specs/.
---

# Task Doc (Intake, Downshift & Scoped Spec)

Ground an intended change in real repository files, classify its size, and either execute immediately (for small fixes) or lock a bounded task doc before multi-layer implementation.

## 1. Classify & Downshift First

Do **not** create ceremony for small work:

- **Small / Fix:** Bounded change with clear desired behavior and no material cross-module contract, schema migration, or permission redesign. **Skip the task doc** and execute the requested fix directly, then run `npm run agent:lint`.
- **Improvement:** Multi-file refactor or UX enhancement with settled behavior. Write a compact task doc only if cross-session handoff or high blast radius justifies it; otherwise execute in clean vertical steps.
- **Feature-Grade:** New database migrations, cross-app DTO contracts (`apps/api` + `apps/app-web`), multi-role permissions, or multi-step workflows. Scope and author a bounded task doc in `context/specs/<slug>.md` using [`references/task-template.md`](references/task-template.md).

## 2. Ground Inventory Against Code

Before authoring a task doc or changing code:
- Read the exact entities, DTOs, controllers, API hooks, and feature components involved.
- Ask only about genuine product/scope ambiguities the codebase cannot answer.
- Explicitly list **preserved contracts** and **out-of-scope exclusions** so adjacent cleanup never creeps into the task.

## 3. Authorization & Execution Boundary

- If the user asked only to plan/spec, stop after presenting the grounded task doc and open decisions.
- If the user already authorized building the feature and no blocking ambiguity remains, proceed cleanly from the scoped inventory through implementation, `npm run agent:fix` / `npm run agent:lint`, and `review-implementation`.
