---
name: Codegen zod.int() fix
description: Orval 8.23 emits zod.int() which doesn't exist in Zod v3 — a sed patch in the codegen script fixes it
---

## Rule
After any change to `lib/api-spec/openapi.yaml`, run codegen: `pnpm --filter @workspace/api-spec run codegen`. Do NOT remove the sed patch.

## Why
Orval 8.23 generates `zod.int()` (Zod v4 syntax). The workspace uses Zod v3.25.x which has no `zod.int()`. The codegen script in `lib/api-spec/package.json` runs a `sed -i` after Orval to replace `zod.int()` → `zod.number().int()` in the generated `lib/api-zod/src/generated/api.ts`.

## How to apply
Always run codegen through the npm script, never call Orval directly — the script includes the sed fix and a full typecheck.
