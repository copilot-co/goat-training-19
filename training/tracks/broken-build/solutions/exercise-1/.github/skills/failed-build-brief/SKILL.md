---
name: failed-build-brief
description: Writes a complete assignment for investigating a failed GOAT build (goal, context, boundaries, output, success check) and defines the report format. Use whenever an agent investigates or delegates a CI failure.
---
# Failed build brief

Use this brief before investigating a failed build or delegating part of one. An agent only knows
what the brief tells it.

## Brief template

Fill in every field. If a value is unknown, write how to find it.

| Field | What to write |
|---|---|
| Goal | Find the likely cause of the failed build on PR #NUMBER. |
| Context | Failed run ID, PR commit SHA, failed step log, PR diff, `.github/workflows/ci.yml`. |
| Boundaries | Read only. Do not edit code, rerun CI, publish comments, or merge. |
| Output | Likely cause, cited evidence, uncertainty, next useful check. |
| Success check | Evidence matches the run ID and commit SHA. Anything not verified is labeled. |

When delegating, narrow the Goal to one area (logs, diff, or tests) and name who checks the
combined result.

## Report format

```markdown
### Failed build report: PR #NUMBER (run RUN_ID, commit SHA)

**Likely cause:** one sentence, qualified ("likely", "confirmed").

**Evidence**
- file:line or log line, and what it shows

**Uncertainty:** what is not verified yet.

**Next useful check:** one concrete command or test.
```

## GOAT-specific checks

- TypeScript errors that name a field on `Order` usually mean a rename in `src/orders` that a
  consumer (`src/billing`, `web/src/types.ts` and `OrderConfirmation.tsx`) did not follow.
- A compiler "Did you mean" suggestion is a hint, not a fix. Confirm the suggested field has the
  same meaning before recommending it.
