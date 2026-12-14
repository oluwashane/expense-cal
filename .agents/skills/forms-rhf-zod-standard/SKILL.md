---
name: forms-rhf-zod-standard
description: Build, refactor, or review React Hook Form and Zod forms, field validation, payload normalization, and API error mapping in apps/app-web.
---

# Forms Standard (React Hook Form + Zod)

Use React Hook Form for form state and Zod (`@hookform/resolvers/zod`) for validation across `apps/app-web`.

## Schema & Placement

- Place feature-scoped schemas in `src/features/<feature>/schemas/` (or `types/`) and cross-app schemas in `libs/shared` (`@passforge/shared`).
- Derive form types directly via `z.infer<typeof schema>` instead of maintaining duplicate interfaces.
- Verify exact field names, optionality, enums, and coercion rules against the target NestJS DTO before writing the Zod schema.
- Normalize optional empty strings (`""` → `undefined`) intentionally at the schema or submit boundary when backend `@IsOptional()` DTOs reject empty strings (e.g., UUID, email, URL, or date fields).

## Form Behavior & Accessibility

- Always provide explicit `defaultValues` in `useForm` so inputs never flip between uncontrolled (`undefined`) and controlled (`""`).
- Render accessible labels, required indicators (`<span className="text-destructive ml-0.5" aria-hidden="true">*</span>` on mandatory fields), helper text, and field-level validation messages consistently.
- Disable submit triggers (`disabled={isSubmitting || mutation.isPending}`) while submission is in flight to prevent duplicate mutations.
- Preserve user-entered values on recoverable API failures; map field validation errors to `setError(field, ...)` where applicable and surface request-level errors clearly.
- Keep form draft state inside React Hook Form rather than scattering per-field `useState` hooks.
