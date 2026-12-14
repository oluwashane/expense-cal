---
name: ui-design-standard
description: Build, style, modularize, or review frontend UI components and feature directories using PassForge's crisp pure-white + stark-black + Cobalt Blue + IBM Plex Sans design system, rounded-sm geometry, strict anti-slop rules, and Bulletproof React colocation.
---

# UI Design & Bulletproof React Standard

Authoritative frontend UI and component architecture standard for `apps/app-web` and HTML→PDF Visual Cram Pack templates. Read [`context/ui-system.md`](../../../context/ui-system.md) when you need the full CSS variable and typography token map.

## 1. PassForge Tokens, Typography & Anti-Slop Rules

- **Locked typography (`IBM Plex Sans` + `IBM Plex Mono`):** Use `font-sans` (`IBM Plex Sans`) for all headings, UI controls, stems (`max-w-[62ch] leading-[1.65]`), and rationales. Use `font-mono tabular-nums` (`IBM Plex Mono`) strictly for numerical values (timers, readiness %, formulas, prices) — never for uppercase eyebrow pills above headings.
- **Semantic tokens only (Pure White + Stark Black + Cobalt Blue):** Use `bg-background` (`#FFFFFF`), `bg-card`, `bg-secondary`, `bg-muted`, `text-foreground` (`#09090B`), `text-muted-foreground`, `border-border`, `bg-primary text-primary-foreground`, `bg-accent text-accent-foreground` (Cobalt Blue `#1D4ED8`), `bg-success/10 text-success`, `bg-warning/10 text-warning`, `bg-destructive/10 text-destructive`, and `.domain-accent-1`..`.domain-accent-5`. Never write hardcoded hex codes or raw Tailwind palette classes (`bg-blue-600`, `text-slate-500`).
- **Global `rounded-sm` geometry:** Cards, panels, dialogs, buttons, inputs, selects, badges, and segmented tabs standardize on `rounded-sm` with `1px` `border-border` hairlines.
- **Strict Anti-Slop Bans:** Never use beige+serif+terracotta AI templates, uppercase monospace eyebrow pills above headlines, fake static "Live Preview" dashboard widgets, generic 3-stat rows under CTAs, purple/indigo/cyan gradients, glassmorphism, sparkle/wand icons, or guilt streak popups.
- **Complete states:** Cover `bg-muted` loading skeletons, concise empty states, and human-readable error states with retry on every data view.

## 2. Bulletproof React Feature Colocation

Place code as close to where it changes as possible inside `src/features/<feature>/`:

```text
src/features/<feature>/
├── components/        # Container shell, section sub-components, dialogs, table columns
│   └── index.ts
├── hooks/             # Feature state, wizard, or scoped query hooks
├── utils/             # Pure domain formatters, filters, and math (no JSX)
├── schemas/           # Zod form/search schemas (when applicable)
├── types/             # Feature TypeScript contracts
├── <feature>.test.tsx # Colocated Vitest unit/component tests
└── index.ts           # Public API barrier
```

- **Public `index.ts` barrier:** Routes (`src/routes/`) and other features import exclusively from `@/features/<feature>`, never deep internal paths (`@/features/<feature>/components/...`). Files inside the same feature use relative imports.
- **Rule of Three:** Keep helpers/components inside `features/<feature>/` until at least 3 distinct features share them; only then promote generic primitives to `src/components/ui/` or `src/utils/`.

## 3. Single-Responsibility Modularity (<180 Lines)

Prevent and decompose monolithic files using four clean layers:
1. **Container / Shell:** Connects route search params and queries, delegating layout sections to sub-components.
2. **Section Sub-Components:** Focused UI blocks (`Header`, `FilterBar`, `DataTable` columns, `ActionDialog`) with explicit `Props` interfaces and named exports.
3. **Presentation Primitives:** Pure, side-effect-free visual elements.
4. **Custom Hooks & Utils:** Complex state transitions in `hooks/use-<feature>.ts` and pure calculations in `utils/`.

## Pre-Finish Gate

Hold any UI change that introduces beige/serif AI clichés, uppercase mono eyebrow pills, fake preview cards, purple/blue gradients, glassmorphism, raw hex/Tailwind color classes, `rounded-xl`/`rounded-2xl` bloat inside `rounded-sm` cards, decorative icon clutter, deep cross-feature imports, or 250+ line monolithic components.
