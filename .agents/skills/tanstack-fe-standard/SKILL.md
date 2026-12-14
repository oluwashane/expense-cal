---
name: tanstack-fe-standard
description: Build or refactor Vite + React 19 + TanStack Router routes, URL search-param schemas (stripSearchParams), route guards, and TanStack Query hooks in apps/app-web.
---

# TanStack Frontend Standard (`apps/app-web`)

`apps/app-web` is a client-rendered **Vite 7 + React 19 + TanStack Router + TanStack Query SPA** (not TanStack Start SSR and not Next.js). Keep route files thin, keep domain UI colocated in `src/features/<feature>/`, and route all HTTP traffic through `src/api/` and `src/queries/`.

## Routing & Access Control (`src/routes/`)

- Keep `src/routes/` focused on `createFileRoute`, `beforeLoad` auth/role guards (`src/utils/route-guards.ts` `requireRoles`), `validateSearch`, suspense/skeleton fallbacks, and composing the feature container imported from `@/features/<feature>`.
- Treat `src/routeTree.gen.ts` as generated output — never edit it manually.
- Redirect unauthenticated sessions to `/sign-in` (preserving return intent where appropriate) and unauthorized roles via `requireRoles`.
- Never introduce Next.js (`next/*`, `'use client'`), React Router DOM, or Remix conventions in `apps/app-web`.

## Two-Way URL Search Params Standard

Whenever a route has filters, pagination, tabs, sorting, or search, store state in TanStack Router search params:

1. **Resilient Zod Schema (`.catch().default()`):**
   Use `.catch(fallback).default(fallback)` so malformed manual URLs (`?page=abc`) fall back cleanly instead of crashing the route error boundary:
   ```ts
   export const directorySearchSchema = z.object({
     page: z.coerce.number().catch(1).default(1),
     limit: z.coerce.number().catch(10).default(10),
     search: z.string().catch('').default(''),
     status: z.enum(['all', 'active', 'pending']).catch('all').default('all'),
   });
   export type DirectorySearch = z.infer<typeof directorySearchSchema>;
   export const defaultDirectorySearch: Partial<DirectorySearch> = {
     page: 1,
     limit: 10,
     search: '',
     status: 'all',
   };
   ```
2. **Clean URLs via `stripSearchParams`:**
   ```ts
   export const Route = createFileRoute('/_dashboard/items')({
     validateSearch: (search) => directorySearchSchema.parse(search),
     search: { middlewares: [stripSearchParams(defaultDirectorySearch)] },
     component: ItemsRoute,
   });
   ```
3. **Functional Navigation & Debouncing:**
   - Update params with `navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true })`.
   - Always reset `page: 1` when changing search, tab, or filter values.
   - Buffer text search inputs in local state and debounce URL updates by ~300ms to prevent keystroke route thrashing.

## TanStack Query & State Ownership

- **Server data belongs in TanStack Query** (`src/queries/` or `src/features/<feature>/hooks/`), backed by typed functions in `src/api/` using `src/utils/request.ts`. Never fetch in `useEffect` or store server lists in Zustand.
- **Zustand** is strictly for client-only ephemeral UI state (sidebar/modal toggles, active step drafts).
- Include validated route search params in `queryKey` (`['items', params]`) so back/forward navigation and URL edits refetch automatically.
- Invalidate affected query keys in mutation `onSuccess` handlers, and clear/reset user-scoped caches on sign-out or exam switch.
