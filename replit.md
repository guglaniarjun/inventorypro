# InventoryPro School OS

A complete multi-tenant inventory and asset management SaaS for schools. Manages departments, locations, inventory items, stock transactions, assets, asset movements, audits, approvals, reports, and activity logs — all with role-based access control.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000/8080)
- `pnpm --filter @workspace/inventorypro run dev` — run the frontend (Vite dev server)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed demo data
- Required env: `DATABASE_URL`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite, Tailwind CSS v4, shadcn/ui, Recharts, TanStack Query, wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: express-session + bcryptjs
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Export: xlsx (SheetJS), jsPDF + jspdf-autotable

## Where things live

- `lib/db/src/schema/` — Drizzle schema files (one per entity)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contract)
- `lib/api-client-react/src/generated/` — Generated React Query hooks
- `lib/api-zod/src/generated/` — Generated Zod schemas
- `artifacts/api-server/src/routes/` — Express route handlers (one file per module)
- `artifacts/api-server/src/middlewares/auth.ts` — requireAuth, SessionUser type
- `artifacts/inventorypro/src/` — React frontend
- `artifacts/inventorypro/src/contexts/AuthContext.tsx` — Auth state
- `artifacts/inventorypro/src/pages/` — All page components
- `scripts/src/seed.ts` — Database seed script

## Architecture decisions

- Contract-first API: OpenAPI spec → codegen → hooks and Zod schemas. Never write raw fetch calls in the frontend.
- Session-based auth (express-session + bcryptjs). No JWT. Sessions stored in memory (upgrade to Redis for production).
- Tenant isolation: all DB queries filter by `tenantId` from the session. Platform admins see all tenants.
- Monorepo with pnpm workspaces: shared libs in `lib/`, deployable apps in `artifacts/`.
- `credentials: 'include'` is set in the custom-fetch to ensure session cookies are sent with every request.

## Product

**Roles:**
- `platform_super_admin` — manages all tenants from `/platform/dashboard`
- `tenant_super_admin` / `admin` — manages their school from `/dashboard`
- `department_incharge` / `staff` — manages their department from `/my-dashboard`
- `auditor` — conducts audits from `/audit-dashboard`

**Demo login credentials (Springfield Public School):**
- Platform Admin: `platformadmin` / `admin123`
- Tenant Admin: `admin` / `admin123`
- Physics Lab: `physicslab` / `admin123`
- Chemistry Lab: `chemistrylab` / `admin123`
- Kitchen: `kitchen` / `admin123`
- Auditor: `auditor` / `admin123`

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `bcrypt` (native) is blocked by pnpm build scripts — use `bcryptjs` (pure JS) instead.
- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `lib/api-spec/openapi.yaml`.
- Always run `pnpm --filter @workspace/db run push` after changing DB schema files.
- Do not run `pnpm dev` at the workspace root — run individual workflow restarts instead.
- Session cookies require `credentials: 'include'` in the custom-fetch (already set in `lib/api-client-react/src/custom-fetch.ts`).
- `SESSION_SECRET` environment secret is required for sessions.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See `lib/api-spec/openapi.yaml` for the full API contract
