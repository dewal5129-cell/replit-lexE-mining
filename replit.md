# Lex Eden Solicitors – Mining & Solid Minerals Workflow

A full-stack practice management system for Lex Eden Solicitors, a Nigerian law firm specialising in mining and solid minerals law. Tracks client matters from intake through fulfilment of mining licences and regulatory approvals under Nigerian law (Minerals & Mining Act 2007, MMSD, MCO).

## Run & Operate

- `pnpm --filter @workspace/lex-eden run dev` — run the frontend (port auto-assigned)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-server run test` — run the API tests against `DATABASE_URL` (use a throwaway database with the schema pushed)
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite, Wouter routing, TanStack React Query, Tailwind CSS v4, Framer Motion
- API: Express 5 (shared `artifacts/api-server`)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec at `lib/api-spec/openapi.yaml`)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle table definitions (clients, team, matters, tasks, filings, documents, milestones, activity)
- `artifacts/api-server/src/routes/` — Express route handlers (clients, team, matters, tasks, filings, documents, milestones, activity, dashboard)
- `artifacts/lex-eden/src/` — React frontend
- `lib/api-client-react/src/generated/` — generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — generated Zod validation schemas (do not edit)

## Architecture decisions

- OpenAPI-first: all API contracts defined in `openapi.yaml`, types generated via Orval; never hand-write what codegen produces.
- `zod.int()` fix: Orval 8.23 generates Zod v4 syntax (`zod.int()`). Since the workspace uses Zod v3.25.x, codegen script post-processes the output with `sed` to replace `zod.int()` with `zod.number().int()`.
- Stage advancement is handled by a dedicated `POST /matters/:id/advance-stage` endpoint that enforces the ordered workflow stages and auto-logs activity.
- Activity logs are auto-created by the backend on key state changes (matter creation, task completion, filing submission, milestone achievement, stage advancement).

## Product

A full mining law workflow management system with:
- **Dashboard** — pipeline overview (matters by stage), metrics, upcoming deadlines, recent activity
- **Matters** — full lifecycle management from intake through closed, with stage advancement, tasks, filings, documents, milestones, and activity timeline
- **Clients** — individual and corporate client management with matter history
- **Team** — attorney and staff directory with roles and specialisations

### Workflow stages (in order)
`intake` → `due_diligence` → `engagement` → `regulatory_filing` → `approval_tracking` → `fulfilment` → `closed`

### Nigerian regulatory context
- Agencies: MMSD (Ministry of Mines & Steel Development), MCO (Mining Cadastre Office), NESREA, DPR, State Ministries
- Licence types: Reconnaissance Permit, Exploration Licence, Mining Lease, Quarry Lease, Small-Scale Mining Lease, Water Use Permit
- Minerals tracked: Gold, Coal, Limestone, Bitumen, Iron Ore, Tin, Columbite, Lead/Zinc

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any change to `lib/api-spec/openapi.yaml`, always re-run codegen: `pnpm --filter @workspace/api-spec run codegen`
- The codegen sed patch is in `lib/api-spec/package.json` — do not remove it or `zod.int()` errors will return
- Do not run `pnpm dev` at workspace root — use individual artifact workflows
- The `mattersTable.openedAt` is a `date` column (string mode, `YYYY-MM-DD`) — pass strings, not Date objects
- Sending `null` clears optional dates; `openedAt` is required, so `null` is rejected with a 400

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
