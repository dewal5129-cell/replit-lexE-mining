---
name: ADR workflow stages
description: matter_category field controls which stage sequence is used; three distinct pipelines exist in the API and frontend
---

## Rule
The `matter_category` column (`mining` | `mediation` | `arbitration` | `general`) determines which stage sequence applies. Never hard-code the mining stages as universal.

## Stage sequences
- **Mining** (default): intake → due_diligence → engagement → regulatory_filing → approval_tracking → fulfilment → closed
- **Mediation**: intake → conflict_check → appointment → pre_mediation → session → settlement → fulfilment → closed
- **Arbitration**: intake → conflict_check → appointment → pleadings → hearing → award → enforcement → closed
- **General**: intake → due_diligence → engagement → fulfilment → closed

## ADR-specific DB fields
Added to `matters` table: `claimant_name`, `respondent_name`, `dispute_value` (numeric 18,2), `dispute_currency`, `seat`, `governing_law`, `adr_institution`, `adr_rules`.
Mining-specific fields (`mineral_type`, `license_type`) are now nullable — not required for ADR matters.

## API
`getStages(matterCategory)` in `artifacts/api-server/src/routes/matters.ts` returns the correct sequence. `advance-stage` reads `matter.matterCategory` to pick the right sequence.

## Frontend
- `NewMatter.tsx`: 4-card category picker at top; mining section / ADR sections (Parties, Institution) render conditionally via `useWatch` on `matterCategory`.
- `MatterDetail.tsx`: `getStages(category)` drives the stage progress bar; ADR matters show blue/purple accent + "Parties" tab; mining matters show "Regulatory Filings" tab. `mineralType`/`licenseType` safely skipped (nullable) for ADR matters.

**Why:** Mediation and arbitration have fundamentally different procedural stages from regulatory mining workflows; conflating them into one sequence would be misleading and prevent correct tracking.
