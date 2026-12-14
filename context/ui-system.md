# PassForge — UI System

Canonical styling and anti-slop reference for `apps/app-web` (`src/styles.css`) and **Playwright HTML→PDF Visual Cram Pack templates**. Uses **Tailwind CSS v4** with `@theme inline` CSS variables (no `tailwind.config.ts`).

---

## 1. Visual Direction: Stark Obsidian Precision (Linear / Palantir / Scale AI Energy)

- **Web Canvas:** Unified stark obsidian black (`#09090B`) across every section — zero jarring black-to-white page jumps.
- **Surfaces & Hairlines:** Elevated charcoal cards (`#111114`), secondary fills (`#18181B`), and crisp `1px` hairlines (`#27272A`).
- **Ink:** Stark white (`#FAFAFA`) for primary typography; neutral zinc (`#A1A1AA`) for secondary copy.
- **Accent:** Sharp **Cobalt Blue (`#2563EB`)** used strictly for high-intent primary CTAs, active indicators, and key interactive highlights.
- **Motion:** Real physical choreography via **GSAP (`gsap` + `ScrollTrigger` + `gsap.quickTo`)** with `gsap.matchMedia()` reduced-motion safety.
- **Print / PDF Parity:** `@media print` flips automatically to crisp pure white (`#FFFFFF`) with stark black (`#09090B`) ink so downloadable Cram Guides print cleanly on paper and iPads.

---

## 2. Locked Typography (Web + PDF Parity)

| Token | Font Family | Weights | Strict Usage |
| :--- | :--- | :--- | :--- |
| `font-sans` / `font-display` | **`IBM Plex Sans`** | `400`, `500`, `600`, `700` | All headlines, navigation, UI controls, exam stems (`max-w-[62ch] leading-[1.65]`), rationales, and study guides. Tight tracking (`tracking-tight`) on headings. |
| `font-mono` | **`IBM Plex Mono`** | `400`, `500`, `600` | Strictly for numerical data: readiness percentages, countdown timers, formulas, prices, and statute codes (`tabular-nums`). **Never** use for decorative uppercase eyebrow pills above headings. |

---

## 3. Semantic Color Tokens (`apps/app-web/src/styles.css`)

In `.tsx` components, **never** write raw hex values or raw Tailwind palette classes (`bg-blue-600`, `text-slate-500`, `bg-emerald-500`). Always use semantic tokens:

| Token / Utility | Hex Value | Purpose |
| :--- | :--- | :--- |
| `--background` (`bg-background`) | `#09090B` | Stark obsidian page canvas (all sections) |
| `--foreground` (`text-foreground`) | `#FAFAFA` | Stark white primary ink |
| `--card` (`bg-card`) | `#111114` | Elevated dark card & console surface |
| `--primary` (`bg-primary`) | `#FAFAFA` | High-contrast light primary buttons / active tabs |
| `--primary-foreground` | `#09090B` | Obsidian text on light primary controls |
| `--accent` (`bg-accent`) | `#2563EB` | **Cobalt Blue** — high-intent CTAs, active highlights |
| `--accent-foreground` | `#FFFFFF` | White text on Cobalt CTAs |
| `--secondary` / `--muted` | `#18181B` | Subtle hover rows, skeleton loaders, secondary surfaces |
| `--muted-foreground` | `#A1A1AA` | Secondary copy & metadata |
| `--border` (`border-border`) | `#27272A` | Crisp 1px hairline dividers & card borders |
| `--input` (`border-input`) | `#3F3F46` | Form input borders |
| `--ring` (`ring-ring`) | `#2563EB` | Accessible keyboard focus ring |
| `--sidebar` (`bg-sidebar`) | `#09090B` | Deep obsidian study studio sidebar |

### Readiness & Answer Feedback Semantics
- **Exam Ready (80–100%) / Correct:** `--success: #047857` → `bg-success/10 text-success`
- **Closing In (60–79%) / Unsure:** `--warning: #B45309` → `bg-warning/10 text-warning`
- **Not Ready (0–59%) / Incorrect / Trap:** `--destructive: #DC2626` → `bg-destructive/10 text-destructive`
- **Exam Domain Accents:** `.domain-accent-1`..`.domain-accent-5` (crisp `2px` left rule using `--domain-1..5` — never muddy pastel background floods).

---

## 4. Geometry & Component Discipline

- **Crisp `rounded-sm` Standard:** Cards, buttons, inputs, dialogs, badges, and segmented tabs standardize on `rounded-sm` with clean `1px` `border-border` hairlines. Never nest `rounded-xl`/`rounded-2xl` pill soup inside `rounded-sm` containers.
- **Segmented Tabs:** Connected bar (`inline-flex h-9 items-stretch rounded-sm border border-border bg-card overflow-hidden divide-x divide-border select-none`), active tab `bg-primary text-primary-foreground font-semibold`, inline count in parentheses (`Weak Topics (4)`).
- **Exam Simulator Focus Mode:** Hides sidebar chrome, pins a calm `font-mono tabular-nums` countdown timer + question navigator strip, and supports keyboard shortcuts (`1–4`, `F`, `Enter`).
- **Print / PDF Parity (`@media print`):** Cram Guides, Cheat Sheets, and Flashcards use `IBM Plex Sans` + `IBM Plex Mono` and `page-break-inside: avoid` on every cheat card and flashcard pair.

---

## 5. Anti-Slop Forbidden List (Hard Reject in Reviews)

Hold and rewrite any UI PR or component that contains:
1. **AI Landing Page Clichés:** Warm beige + chunky serif (`Fraunces`) + terracotta templates, uppercase monospace eyebrow pills above headlines, generic "3-stat rows" under CTAs, fake static "Live Preview" dashboard cards with pastel alert boxes, or generic 3-column centered icon-circle cards.
2. **Gradient / Glass Slop:** Purple/indigo/cyan gradients, glassmorphism blur cards, neon glow shadows, sparkle/magic-wand/robot icons, or guilt-inducing streak popups.
3. **Raw Palette Leaks:** Any hardcoded hex color or raw Tailwind color utility (`bg-blue-600`, `text-gray-500`) inside `.tsx` files.
4. **Incomplete States:** Missing `bg-muted` loading skeletons, concise empty states, or human-readable error states with retry.
