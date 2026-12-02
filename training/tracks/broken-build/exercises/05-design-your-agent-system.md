# Exercise 5: Design and run your agent system

> Deck section: **Designing your agent system** (slide: "Design the smallest system that can succeed")

This is the wrap-up. You write down the system you built, then use it end to end to close PR #42.

<!-- provisioned-note -->
> This repository includes the exercises, scripts, and reference files in `training/`.
> Run the commands in this guide from the repository root.
<!-- provisioned-note -->

## Goal

- Write the operating decisions for the GOAT agent system: outcome and inputs, roles and
  handoffs, controls and owner.
- Run the full loop on PR #42: detect, triage, fix under plan approval, and confirm CI is green.

## Starting state

- Exercises 1 to 4 are on `main`.
- PR #42 is open and failing.

## Step 1: Write the design

1. Copy the design template from the exercises repository into your goat-app copy and open it. It
   follows the three boxes on the slide.

   ```bash
   mkdir -p docs && cp "$PWD/training/shared/docs/AGENT-SYSTEM.md" docs/
   ```

2. Fill it in for what you built. You can ask Copilot to draft it, then edit it yourself:

   ```text
   Fill in docs/AGENT-SYSTEM.md for this repository. Read .github/agents, .github/skills,
   .github/workflows/ci-doctor.md, .github/extensions/ci-triage/extension.mjs,
   automations/, and docs/agent-access-audit.md. For each role, name the agent or workflow, its
   scope, who it hands off to, and its definition of done. Explain why each part uses one agent or
   several. Leave the Owner row for me.
   ```

3. Fill in the owner yourself. The owner is a person, not an agent.
4. Check your design against the pitfalls slide:
   - **Too many agents**: do any parallel agents edit the same files?
   - **Vague handoffs**: does every role have a goal, inputs, and a definition of done?
   - **Unlimited automation**: does anything write without a limit or a checkpoint?

Compare with [`solutions/exercise-5/docs/AGENT-SYSTEM.md`](../solutions/exercise-5/docs/AGENT-SYSTEM.md).

## Step 2: Run the loop on PR #42

```mermaid
flowchart LR
  A[CI fails on PR #42] --> B[CI Doctor: one comment]
  B --> C[ci-triage: draft, approve, post]
  C --> D[Fix in plan mode]
  D --> E[CI green]
```

1. **Bring PR #42 up to date.** Merge `main` into the PR branch so it has the tests from
   Exercise 2:

   ```bash
   gh pr checkout 42
   git merge main
   git push
   ```

   CI fails again. This time `npm test` would also fail: two billing tests catch the missing tax
   that the TypeScript error hides.

2. **Detect.** Wait for the CI Doctor comment on PR #42.
3. **Triage.** Run the dynamic workflow and approve the post:

   ```text
   Run the ci-triage workflow with { "pr": 42, "publish": true }.
   ```

   Read the draft at the checkpoint, then resume the run.
4. **Fix under plan approval.** On the PR branch, start Copilot in plan mode:

   ```bash
   copilot --plan
   ```

   ```text
   Fix the PR #42 build failure using the CI Doctor and ci-triage comments on the PR.
   Keep the new Order.total shape. Update every consumer of the old totalCents field,
   including the web/src storefront, which TypeScript does not link to src/. Run npm run check.
   ```

   Approve the plan only if it:
   - changes `src/billing/invoice.ts` to read `order.total.amountCents`, not `subtotalCents`
   - updates `web/src/types.ts` and `OrderConfirmation.tsx` to read `order.total.amountCents`
   - does not add `// @ts-ignore`, `any`, or skip tests
   - does not change the billing tests

   If it misses any of these, reject the plan and say what is missing.

5. **Verify and ship.** Confirm `npm run check` passes locally, then commit and push. Watch CI turn
   green on PR #42. CI Doctor is skipped, because CI passed.
6. **Review and merge** PR #42 as the owner named in your design.
7. **Close the loop in your Project.** In the "PR #42 recovery" Project from Exercise 2C, ask:

   ```text
   PR #42 is merged. Confirm CI is green on main, list what changed to get there, and mark the
   goal as done. Note anything a person should follow up on.
   ```

   Check that **Overview** shows the work under **Done**.

## You should now have

- [ ] `docs/AGENT-SYSTEM.md` filled in, with a named owner
- [ ] PR #42 with a CI Doctor comment, a `ci-triage` comment, a fix made under an approved plan,
      and a green CI run
- [ ] A working agent system around the GOAT app:

| Exercise | What it added |
|---|---|
| 1 | A specialist agent team and the `failed-build-brief` skill |
| 2 | Tests from `/fleet` and eSIM activation from `/orchestrate` |
| 3 | CI Doctor, `ci-triage`, and an hourly Automation |
| 4 | Least-privilege agents, a one-output workflow, and approval checkpoints |
| 5 | A written design, and the full loop run on a real failure |

## Catch up

Inside your goat-app copy, on `main`:

```bash
node "$PWD/training/scripts/goat.mjs" catch-up broken-build 5
git add -A && git commit -m "Catch up to exercise 5" && git push
```

On the PR #42 branch, apply the reference fix:

```bash
gh pr checkout 42
git merge main
node "$PWD/training/scripts/goat.mjs" fix broken-build
npm run check
git add -A && git commit -m "Fix checkout refactor consumers" && git push
```

Back to the [track overview](../README.md) or the [course overview](../../../README.md).
