# Exercise 2: Coordinating multiple agents

> Deck section: **Coordinating multiple agents** (exercise slide: Fleet, Orch)

In Exercise 1 you found out why PR #42 failed: billing still reads `order.totalCents`, and
`npm test` passed because billing, inventory, and support have no tests. In this exercise you use
`/fleet` to close that test gap in parallel, then use `/orchestrate` to deliver a feature whose
tasks depend on each other. Last, you create a Project in the GitHub Copilot app that keeps track of
PR #42 across sessions.

<!-- provisioned-note -->
> This repository includes the exercises, scripts, and reference files in `training/`.
> Run the commands in this guide from the repository root.
<!-- provisioned-note -->

## Goal

| Part | Slide text | You will |
|---|---|---|
| 2A Coordinate Your Agents | Use /fleet to delegate tasks and execute independent work in parallel. | Add billing, inventory, and support tests at the same time. |
| 2B Orchestrate a Workflow | Explore /orchestrate to coordinate dependencies, execution, and results. | Build eSIM activation: contract, then backend and storefront, then validation. |
| 2C Create a Project | Give Copilot an ongoing goal in the GitHub Copilot app. | Create a "PR #42 recovery" Project that tracks the failing PR and the work around it. |

## Starting state

- Exercise 1 is on `main`: four agents in `.github/agents/` and the `failed-build-brief` skill.
- PR #42 is still open and failing. **Leave it that way.** Exercises 3 and 4 investigate it, and you
  fix it in Exercise 5.
- Pull the latest `main` before you start.

## 2A: Coordinate Your Agents with /fleet

`/fleet` lets a main agent break one request into subtasks, run the independent ones in parallel
as subagents, and combine the results. Writing tests for three unrelated modules is a good fit: the
modules do not share files, so the subagents will not conflict.

1. Start a session on a new branch named `tests/fill-gaps` (Copilot app: new session with a new
   worktree; CLI: `git switch -c tests/fill-gaps`, then `copilot`).
2. Paste this prompt:

   ```text
   /fleet Add Vitest tests for the three GOAT modules that have none. Work on each module in parallel:
   1. tests/billing.test.ts for src/billing/invoice.ts. Build orders with checkout(), never with
      Order object literals, and assert only Invoice fields. Cover the device charge including
      sales tax and the first month of the plan.
   2. tests/inventory.test.ts for src/inventory/inventory.ts. Cover availableUnits, reserve drawing
      from the fullest warehouse first, and both reserve errors. Call resetInventory() in beforeEach.
   3. tests/support.test.ts for src/support/tickets.ts. Cover priorityFor rules, open and close,
      and the unknown category error. Call resetTickets() in beforeEach.
   Do not change files in src/. When all three are done, run npm run check and report the results.
   ```

3. Watch the work split. In the CLI, run `/tasks` to see each subagent, open its live transcript,
   and check its status. In the Copilot app, follow the subagents in the session timeline.
4. When the main agent reports, confirm `npm run check` passes and review the three new files.
5. Commit, push, open a pull request, and merge it into `main` once CI is green.

Why "build orders with `checkout()`"? Tests that write `Order` literals break whenever the order
shape changes. Tests that call `checkout()` keep working after a correct refactor, and still fail
on a broken one. You will see this in Exercise 5.

> Tip: the same pattern works from plan mode. Press Shift+Tab to plan, then choose
> **Accept plan and continue in Autopilot + /fleet**.

## 2B: Orchestrate a Workflow with /orchestrate

GOAT wants customers to activate an eSIM from the storefront. Unlike 2A, these tasks depend on
each other:

```mermaid
flowchart LR
  C[API contract] --> B[Backend session]
  C --> F[Storefront session]
  B --> V[Validation]
  F --> V
```

`/orchestrate` is a built-in skill in the GitHub Copilot app. It splits the work, creates
coordinated sessions, orders them by their dependencies, and tracks the results.

1. In the Copilot app, start a session in your goat-app copy on `main`.
2. Paste this prompt:

   ```text
   /orchestrate Add eSIM activation to the GOAT store. Coordinate these tasks and respect their
   dependencies:
   1. Contract first: write docs/api/esim.md defining POST /api/esim/activations
      (body customerId, sku, planId; 201 returns id, customerId, sku, planId, status "pending",
      activationCode) and GET /api/esim/activations/:id. Errors: 400 when the phone is not
      esimCapable or the plan is incompatible, 404 for unknown sku, plan, or activation.
   2. After the contract is agreed, in parallel:
      a. Backend session: implement src/esim/esim.ts and the two routes in src/app.ts, with tests
         in tests/esim.test.ts. Reuse getPhone, getPlan, and isCompatible.
      b. Storefront session: add an EsimActivation React component in
         web/src/components/EsimActivation.tsx with a component test, and mount it in App.tsx
         below checkout. Do not change the checkout components. Only list phones where
         esimCapable is true.
   3. Validation last: with both changes together, run npm run check, start the app, and confirm
      the form works against the API. Report any mismatch with the contract.
   Each session works on its own branch. Give me one combined status report at the end.
   ```

3. Watch the orchestrator create sessions. Notice:
   - the contract session runs first, and the other two wait for it
   - the backend and storefront sessions run at the same time, sharing only the contract
   - the orchestrator checks both results before reporting
4. Review each session's changes, the same way you would review a teammate's work.
5. Merge the work into `main` in dependency order (contract, backend, storefront), or ask the
   orchestrator to combine the branches into a single pull request for you to review.
6. Run the app (`npm run build && npm start`), open http://localhost:3000, and activate an eSIM for
   a GOAT X1.

Discussion: why not use `/fleet` for 2B? `/fleet` is best for independent parts in one session.
`/orchestrate` coordinates separate sessions, manages the order between them, and integrates the
results.

## 2C: Create a Project in the GitHub Copilot app

`/orchestrate` coordinates sessions for one request. A **Project** holds an ongoing goal. You come
back to it over days, it remembers the work so far, and it can start sessions, track pull requests,
and set up recurring tasks toward that goal. Projects are in public preview. See
[Working with projects in the GitHub Copilot app](https://docs.github.com/en/copilot/how-tos/github-copilot-app/working-with-projects).

1. In the Copilot app sidebar, next to **Projects**, click **+**. The **New project** page opens.
2. Under **Which repositories should this Project use?**, search for your goat-app copy
   (`<you>/goat`) and click **Add repositories**.
3. Paste this goal and initial task, then send it:

   ```text
   I want to use this project to get PR #42 "Checkout refactor" merged safely in <you>/goat.

   First, check the current state without changing any code: the PR's CI status and failing step,
   the files it changes, and which work from today (the new tests and eSIM activation) is already
   on main. Summarize what is known, what is still open, and the next decision a person needs to
   make. Do not push, merge, or open pull requests.
   ```

4. Open **Overview** in the right-hand panel. Find the session the Project started, and look at the
   groups: **Needs input**, **Open**, **Working** and **Done**. Click the session to read its
   conversation.
5. Ask for a follow-up in the Project conversation:

   ```text
   Which consumers of Order.totalCents would break if the rename were finished? List them with
   file and line, and say which ones TypeScript cannot check. Do not change code.
   ```

6. Optional: open **Library**, click **Add**, then **Add file...**, and add `scenario/README.md`
   from the exercises repository only if your facilitator says so. It contains the answer.

You will return to this Project in Exercise 5, when the PR is fixed under plan approval.

Discussion: when would you use each one? Use a single session for one task in one repository,
`/orchestrate` for one request with dependent parts, and a Project when the goal lasts longer than
one request and you want one place to check its status.

## You should now have

- [ ] `tests/billing.test.ts`, `tests/inventory.test.ts`, `tests/support.test.ts` on `main`
- [ ] eSIM activation on `main`: `docs/api/esim.md`, `src/esim/esim.ts`, routes, `web/src/components/EsimActivation.tsx`,
      `tests/esim.test.ts`
- [ ] `npm run check` passes on `main` with about 28 tests
- [ ] A "PR #42 recovery" Project in the Copilot app, with your goat-app copy added and a status
      summary in its conversation
- [ ] PR #42 still open. If you merge `main` into it now, the new billing tests also fail. They
      catch the bug that slipped through before.

## Catch up

```bash
node "$PWD/training/scripts/goat.mjs" catch-up broken-build 2
npm run check
git add -A && git commit -m "Catch up to exercise 2" && git push
```

Reference files: [`solutions/exercise-2`](../solutions/exercise-2).

Next: [Exercise 3: Automating workflows](03-automating-workflows.md)
