---
name: brainstorm
description: Explore unsettled product, architecture, or domain design questions through codebase-grounded discussion and tradeoff comparison before delivery scope is locked.
---

# Brainstorm

Help resolve open product or architectural questions, compare credible approaches, and recommend the cleanest path before committing to implementation.

## Scope & Routing

- Use when requirements, domain boundaries, or technical design are unsettled.
- When scope is already clear or bounded for delivery, use `task-doc` instead (which downshifts small fixes straight to execution).
- Exploration and saved specs do **not** authorize editing product code or committing; wait for explicit go-ahead before implementing.

## Proportionate Discovery

1. **Inspect code before asking:** Read the relevant `apps/api/src/domain/` and `apps/app-web/src/features/` files first — never ask the user questions the repository already answers.
2. **Focused questions:** Ask only questions whose answers materially change the design (one concise turn or `ask_question` when discrete options exist). Accept complete notes without forcing unnecessary back-and-forth.
3. **Credible tradeoffs:** For real architectural choices, compare 2–3 viable options (including keeping existing abstractions when sufficient) and lead with a clear recommendation grounded in PassForge's constraints (source-grounded AI + Critic gate, `UserExamEntitlement` isolation, Bulletproof React colocation).
4. **Disprove your favorite:** Actively check for schema migration risks, role-permission leaks, or cache-invalidation traps that could break the preferred option.

## Output

Match the depth of the request:
- **Short exploration:** Concise recommendation, tradeoffs, and open decisions directly in chat.
- **Substantial feature design:** Save or update a crisp spec in `context/specs/<topic>-spec.md` (marked proposed or accepted) covering problem, scope/exclusions, data & API boundaries, UI flow, risks, and verification criteria — without line-by-line boilerplate.
